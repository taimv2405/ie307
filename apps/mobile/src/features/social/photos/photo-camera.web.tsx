import { Image } from "expo-image";
import { CameraOff, SwitchCamera, X } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Modal, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

import { drawPhoto } from "./draw-photo.web";
import type { PhotoCameraProps } from "./photo-camera";
import type { PickedPhoto } from "./picked-photo";

type Problem = "cameraBlocked" | "noCamera" | "cameraBusy";

/** Browsers only hand out the camera on localhost and over HTTPS. */
export const hasPhotoCamera = () =>
  typeof navigator.mediaDevices?.getUserMedia === "function";

function toProblem(error: unknown): Problem {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "cameraBlocked";
  }
  return name === "NotFoundError" ? "noCamera" : "cameraBusy";
}

const stop = (stream: MediaStream) =>
  stream.getTracks().forEach((track) => track.stop());

export function PhotoCamera({ onTake, onClose }: PhotoCameraProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [wanted, setWanted] = useState({ facing: "environment", attempt: 0 });
  const [status, setStatus] = useState<"starting" | "ready" | Problem>(
    "starting",
  );
  const [isMirrored, setIsMirrored] = useState(false);
  const [canFlip, setCanFlip] = useState(false);
  const [shot, setShot] = useState<PickedPhoto | null>(null);

  useEffect(() => {
    let isOver = false;
    let stream: MediaStream | null = null;

    async function start() {
      try {
        const opened = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: wanted.facing },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
        });
        if (isOver || !videoRef.current) {
          stop(opened);
          return;
        }
        stream = opened;
        videoRef.current.srcObject = opened;
        // Everyone expects a mirror, except from the back of a phone.
        const [track] = opened.getVideoTracks();
        setIsMirrored(track?.getSettings().facingMode !== "environment");
        const devices = await navigator.mediaDevices.enumerateDevices();
        if (isOver) return;
        setCanFlip(
          devices.filter(({ kind }) => kind === "videoinput").length > 1,
        );
      } catch (error) {
        if (!isOver) setStatus(toProblem(error));
      }
    }

    void start();
    return () => {
      isOver = true;
      if (stream) stop(stream);
    };
  }, [wanted]);

  function restart(facing: string) {
    setStatus("starting");
    setWanted(({ attempt }) => ({ facing, attempt: attempt + 1 }));
  }

  async function shoot() {
    const video = videoRef.current;
    if (!video) return;
    const { videoWidth: width, videoHeight: height } = video;
    const photo = await drawPhoto(video, { width, height });
    if (photo) setShot(photo);
    else setStatus("cameraBusy");
  }

  function dropShot() {
    if (shot) URL.revokeObjectURL(shot.uri);
    setShot(null);
  }

  function close() {
    dropShot();
    onClose();
  }

  const isReady = status === "ready";
  const problem = isReady || status === "starting" ? null : status;

  return (
    <Modal visible onRequestClose={close}>
      <View
        testID="photo-camera"
        role="dialog"
        aria-modal
        aria-label={t("social.chat.photo.camera")}
        className="flex-1 bg-black"
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          onLoadedData={() => setStatus("ready")}
          style={{
            position: "absolute",
            width: "100%",
            height: "100%",
            objectFit: "contain",
            transform: isMirrored ? "scaleX(-1)" : undefined,
            visibility: isReady && !shot ? "visible" : "hidden",
          }}
        />
        {shot && (
          <Image
            source={shot.uri}
            alt={t("social.chat.photo.shot")}
            contentFit="contain"
            style={{ position: "absolute", width: "100%", height: "100%" }}
          />
        )}
        {status === "starting" && (
          <View className="absolute inset-0 items-center justify-center">
            <ActivityIndicator size="large" color="#fff" />
          </View>
        )}
        {problem && (
          <View
            testID="photo-camera-problem"
            className="flex-1 items-center justify-center gap-4 px-8"
          >
            <Icon as={CameraOff} size={40} className="text-white" />
            <Text className="max-w-sm text-center font-bold text-white">
              {t(`social.chat.photo.problems.${problem}`)}
            </Text>
            <Button onPress={() => restart(wanted.facing)}>
              <Text>{t("social.chat.photo.tryAgain")}</Text>
            </Button>
          </View>
        )}

        <Pressable
          role="button"
          testID="photo-camera-close"
          aria-label={t("social.chat.photo.closeCamera")}
          onPress={close}
          style={{ top: insets.top + 12 }}
          className="absolute right-3.5 h-11 w-11 items-center justify-center rounded-full bg-black/50 active:opacity-70"
        >
          <Icon as={X} size={20} className="text-white" />
        </Pressable>

        {shot ? (
          <View
            style={{ bottom: insets.bottom + 24 }}
            className="absolute inset-x-0 flex-row justify-center gap-3 px-5"
          >
            <Button
              testID="photo-camera-retake"
              variant="secondary"
              onPress={dropShot}
              className="max-w-[180px] flex-1"
            >
              <Text>{t("social.chat.photo.retake")}</Text>
            </Button>
            <Button
              testID="photo-camera-use"
              onPress={() => onTake(shot)}
              className="max-w-[180px] flex-1"
            >
              <Text>{t("social.chat.photo.use")}</Text>
            </Button>
          </View>
        ) : (
          !problem && (
            <View
              pointerEvents="box-none"
              style={{ bottom: insets.bottom + 24 }}
              className="absolute inset-x-0 flex-row items-center justify-center"
            >
              <Pressable
                role="button"
                testID="photo-camera-shutter"
                aria-label={t("social.chat.photo.camera")}
                disabled={!isReady}
                onPress={() => void shoot()}
                className={cn(
                  "h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-black/20 active:scale-95",
                  !isReady && "opacity-50",
                )}
              >
                <View className="h-[60px] w-[60px] rounded-full bg-white" />
              </Pressable>
              {canFlip && (
                <Pressable
                  role="button"
                  testID="photo-camera-flip"
                  aria-label={t("social.chat.photo.flip")}
                  disabled={!isReady}
                  onPress={() =>
                    restart(wanted.facing === "user" ? "environment" : "user")
                  }
                  className="absolute right-6 h-12 w-12 items-center justify-center rounded-full bg-black/50 active:opacity-70"
                >
                  <Icon as={SwitchCamera} size={22} className="text-white" />
                </Pressable>
              )}
            </View>
          )
        )}
      </View>
    </Modal>
  );
}
