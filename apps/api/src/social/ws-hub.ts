import { createHash } from "node:crypto";
import type { IncomingMessage, Server } from "node:http";
import type { Duplex } from "node:stream";
import type { SocialWsEvent } from "@ie307/contracts";
import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { verifyAccessToken } from "../modules/auth/utils/auth.crypto.js";

const WS_MAGIC_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
const OPCODE_TEXT = 0x1;
const OPCODE_CLOSE = 0x8;
const OPCODE_PING = 0x9;
const OPCODE_PONG = 0xa;
const MAX_FRAME_BYTES = 64 * 1024;
const HEARTBEAT_MS = 25_000;

export type DecodedWsFrame = {
  opcode: number;
  payload: Buffer;
};

/** Encodes a server-to-client (unmasked) RFC 6455 WebSocket text frame. */
export function encodeWsTextFrame(text: string): Buffer {
  return encodeWsFrame(OPCODE_TEXT, Buffer.from(text, "utf8"));
}

/** Encodes a server-to-client RFC 6455 frame for any opcode. */
export function encodeWsFrame(opcode: number, payload: Buffer): Buffer {
  const len = payload.length;
  let header: Buffer;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

/** Decodes zero or more complete RFC 6455 frames from a stream buffer. */
export function decodeWsFrames(buffer: Buffer): {
  frames: DecodedWsFrame[];
  remainder: Buffer;
} {
  const frames: DecodedWsFrame[] = [];
  let offset = 0;

  while (offset + 2 <= buffer.length) {
    const firstByte = buffer[offset];
    const secondByte = buffer[offset + 1];
    const opcode = firstByte & 0x0f;
    const masked = (secondByte & 0x80) !== 0;
    let payloadLen = secondByte & 0x7f;
    let headerLen = 2;

    if (payloadLen === 126) {
      if (offset + 4 > buffer.length) break;
      payloadLen = buffer.readUInt16BE(offset + 2);
      headerLen = 4;
    } else if (payloadLen === 127) {
      if (offset + 10 > buffer.length) break;
      const bigLen = buffer.readBigUInt64BE(offset + 2);
      if (bigLen > BigInt(MAX_FRAME_BYTES)) {
        return { frames, remainder: Buffer.alloc(0) };
      }
      payloadLen = Number(bigLen);
      headerLen = 10;
    }

    if (payloadLen > MAX_FRAME_BYTES) {
      return { frames, remainder: Buffer.alloc(0) };
    }

    const maskLen = masked ? 4 : 0;
    const totalLen = headerLen + maskLen + payloadLen;
    if (offset + totalLen > buffer.length) break;

    const payloadStart = offset + headerLen + maskLen;
    const rawPayload = buffer.subarray(payloadStart, payloadStart + payloadLen);
    let payload: Buffer;
    if (masked) {
      const maskKey = buffer.subarray(
        offset + headerLen,
        offset + headerLen + 4,
      );
      payload = Buffer.alloc(payloadLen);
      for (let i = 0; i < payloadLen; i += 1) {
        payload[i] = rawPayload[i] ^ maskKey[i & 3];
      }
    } else {
      payload = Buffer.from(rawPayload);
    }

    frames.push({ opcode, payload });
    offset += totalLen;
  }

  return {
    frames,
    remainder:
      offset < buffer.length
        ? Buffer.from(buffer.subarray(offset))
        : Buffer.alloc(0),
  };
}

export type ClientWsMessage = {
  type?: string;
  roomId?: string;
  isTyping?: boolean;
  isVisible?: boolean;
};

type WsConnection = {
  userId: number;
  socket: Duplex;
  buffer: Buffer;
  /** Whether anything came back since the last ping. */
  isAlive: boolean;
  /** False while the app is in the background, or its browser tab hidden. */
  isVisible: boolean;
};

@Injectable()
export class SocialRealtimeHub implements OnModuleDestroy {
  private readonly logger = new Logger(SocialRealtimeHub.name);
  private readonly connections = new Map<number, Set<WsConnection>>();
  private readonly disconnectListeners = new Set<(userId: number) => void>();
  private messageHandler:
    ((userId: number, payload: ClientWsMessage) => void) | null = null;
  private heartbeatTimer: NodeJS.Timeout | null = null;
  private attached = false;

  constructor(private readonly config: ConfigService) {}

  attach(server: Server) {
    if (this.attached) return;
    this.attached = true;

    server.on(
      "upgrade",
      (req: IncomingMessage, socket: Duplex, head: Buffer) => {
        const reqUrl = new URL(req.url ?? "/", "http://localhost");
        if (reqUrl.pathname !== "/ws/social") {
          return;
        }
        this.handleUpgrade(req, reqUrl, socket, head);
      },
    );

    this.heartbeatTimer = setInterval(() => {
      const ping = encodeWsFrame(OPCODE_PING, Buffer.alloc(0));
      for (const set of this.connections.values()) {
        for (const conn of set) {
          // A phone that lost its network never says goodbye.
          if (!conn.isAlive) {
            conn.socket.destroy();
            this.removeConnection(conn);
            continue;
          }
          conn.isAlive = false;
          try {
            if (!conn.socket.destroyed) {
              conn.socket.write(ping);
            }
          } catch {
            this.removeConnection(conn);
          }
        }
      }
    }, HEARTBEAT_MS);

    this.logger.log("Realtime WebSocket hub listening on /ws/social");
  }

  onModuleDestroy() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    const closeFrame = encodeWsFrame(OPCODE_CLOSE, Buffer.alloc(0));
    for (const set of this.connections.values()) {
      for (const conn of set) {
        try {
          conn.socket.end(closeFrame);
        } catch {
          // ignore
        }
      }
    }
    this.connections.clear();
  }

  onUserDisconnected(listener: (userId: number) => void) {
    this.disconnectListeners.add(listener);
  }

  onClientMessage(handler: (userId: number, payload: ClientWsMessage) => void) {
    this.messageHandler = handler;
  }

  isUserOnline(userId: number): boolean {
    const set = this.connections.get(userId);
    return Boolean(set && set.size > 0);
  }

  /** Whether they have the app in front of them right now. */
  isUserLooking(userId: number): boolean {
    const set = this.connections.get(userId);
    return set !== undefined && [...set].some(({ isVisible }) => isVisible);
  }

  getOnlineUserIds(): number[] {
    return [...this.connections.keys()];
  }

  getOnlineCount(): number {
    return this.connections.size;
  }

  /** Closes the app's connections of an account that is gone. */
  disconnectUser(userId: number) {
    const closeFrame = encodeWsFrame(OPCODE_CLOSE, Buffer.alloc(0));
    for (const conn of this.connections.get(userId) ?? []) {
      conn.socket.end(closeFrame);
      this.removeConnection(conn);
    }
  }

  sendToUser(userId: number, event: SocialWsEvent) {
    const set = this.connections.get(userId);
    if (!set || set.size === 0) return;
    const frame = encodeWsTextFrame(JSON.stringify(event));
    for (const conn of set) {
      try {
        if (!conn.socket.destroyed) {
          conn.socket.write(frame);
        }
      } catch {
        this.removeConnection(conn);
      }
    }
  }

  broadcast(event: SocialWsEvent) {
    const frame = encodeWsTextFrame(JSON.stringify(event));
    for (const set of this.connections.values()) {
      for (const conn of set) {
        try {
          if (!conn.socket.destroyed) {
            conn.socket.write(frame);
          }
        } catch {
          this.removeConnection(conn);
        }
      }
    }
  }

  private handleUpgrade(
    req: IncomingMessage,
    reqUrl: URL,
    socket: Duplex,
    head: Buffer,
  ) {
    const token = reqUrl.searchParams.get("token")?.trim() ?? "";
    const secret =
      this.config.get<string>("JWT_ACCESS_SECRET") ??
      this.config.get<string>("JWT_SECRET") ??
      "ie307-dev-jwt-secret";
    const payload = token ? verifyAccessToken(token, secret) : null;
    const wsKey = req.headers["sec-websocket-key"];

    if (!payload || typeof wsKey !== "string" || !wsKey) {
      socket.write("HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n");
      socket.destroy();
      return;
    }

    const acceptKey = createHash("sha1")
      .update(wsKey + WS_MAGIC_GUID)
      .digest("base64");

    socket.write(
      [
        "HTTP/1.1 101 Switching Protocols",
        "Upgrade: websocket",
        "Connection: Upgrade",
        `Sec-WebSocket-Accept: ${acceptKey}`,
        "\r\n",
      ].join("\r\n"),
    );

    const conn: WsConnection = {
      userId: payload.sub,
      socket,
      buffer: Buffer.alloc(0),
      isAlive: true,
      isVisible: true,
    };

    const prevCount = this.connections.size;
    let userSet = this.connections.get(payload.sub);
    if (!userSet) {
      userSet = new Set();
      this.connections.set(payload.sub, userSet);
    }
    userSet.add(conn);

    const onlineCount = this.connections.size;
    this.sendToUser(payload.sub, {
      type: "connected",
      userId: payload.sub,
      onlineCount,
    });
    if (onlineCount !== prevCount) {
      this.broadcast({ type: "presence", onlineCount });
    }

    const processChunk = (chunk: Buffer) => {
      conn.isAlive = true;
      conn.buffer =
        conn.buffer.length > 0 ? Buffer.concat([conn.buffer, chunk]) : chunk;
      const { frames, remainder } = decodeWsFrames(conn.buffer);
      conn.buffer = remainder;

      for (const frame of frames) {
        if (frame.opcode === OPCODE_CLOSE) {
          try {
            socket.end(encodeWsFrame(OPCODE_CLOSE, Buffer.alloc(0)));
          } catch {
            // ignore
          }
          this.removeConnection(conn);
          return;
        }
        if (frame.opcode === OPCODE_PING) {
          try {
            socket.write(encodeWsFrame(OPCODE_PONG, frame.payload));
          } catch {
            this.removeConnection(conn);
          }
          continue;
        }
        if (frame.opcode === OPCODE_TEXT) {
          try {
            const parsed = JSON.parse(
              frame.payload.toString("utf8"),
            ) as ClientWsMessage;
            if (parsed.type === "visibility") {
              conn.isVisible = parsed.isVisible !== false;
            } else {
              this.messageHandler?.(conn.userId, parsed);
            }
          } catch {
            // ignore malformed JSON
          }
        }
      }
    };

    if (head.length > 0) {
      processChunk(head);
    }
    socket.on("data", processChunk);
    socket.on("close", () => this.removeConnection(conn));
    socket.on("error", () => this.removeConnection(conn));
  }

  private removeConnection(conn: WsConnection) {
    const userSet = this.connections.get(conn.userId);
    if (!userSet) return;
    userSet.delete(conn);
    if (userSet.size === 0) {
      this.connections.delete(conn.userId);
      for (const listener of this.disconnectListeners) {
        listener(conn.userId);
      }
      this.broadcast({
        type: "presence",
        onlineCount: this.connections.size,
      });
    }
  }
}
