import {
  type AnswerFinalWordRequest,
  answerFinalWordRequestSchema,
  type GameState,
  type OpenColumnRequest,
  openColumnRequestSchema,
  type ReadHeardRequest,
  readHeardRequestSchema,
  type ReadHeardResponse,
  type StonesTurnRequest,
  stonesTurnRequestSchema,
  type TurnStoneRequest,
  turnStoneRequestSchema,
} from "@ie307/contracts";
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from "@nestjs/common";
import { CurrentUser } from "../../common/decorators/current-user.decorator.js";
import { AuthGuard } from "../../common/guards/auth.guard.js";
import type { AccessTokenPayload } from "../../common/types/auth.types.js";
import { GamesService } from "../games.service.js";
import { NounDictionary } from "../noun-dictionary.js";
import { StonesLibrary } from "./stones-library.js";
import { readHeard } from "./stones.js";

@Controller("social/rooms/:roomId/game/stones")
@UseGuards(AuthGuard)
@UsePipes(new StandardSchemaValidationPipe())
export class StonesController {
  constructor(
    private readonly games: GamesService,
    private readonly dictionary: NounDictionary,
    private readonly library: StonesLibrary,
  ) {}

  @Post("turn")
  @HttpCode(HttpStatus.OK)
  turn(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: turnStoneRequestSchema }) body: TurnStoneRequest,
  ): Promise<GameState> {
    return this.games.playStones(user.sub, roomId, (stones) =>
      stones.turnStone(user.sub, body),
    );
  }

  @Post("open")
  @HttpCode(HttpStatus.OK)
  open(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: openColumnRequestSchema }) body: OpenColumnRequest,
  ): Promise<GameState> {
    return this.games.playStones(user.sub, roomId, (stones, find) =>
      stones.openColumn(user.sub, body, find),
    );
  }

  @Post("pass")
  @HttpCode(HttpStatus.OK)
  pass(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: stonesTurnRequestSchema }) body: StonesTurnRequest,
  ): Promise<GameState> {
    return this.games.playStones(user.sub, roomId, (stones) =>
      stones.pass(user.sub, body.turn),
    );
  }

  @Post("ready")
  @HttpCode(HttpStatus.OK)
  ready(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: stonesTurnRequestSchema }) body: StonesTurnRequest,
  ): Promise<GameState> {
    return this.games.playStones(user.sub, roomId, (stones) =>
      stones.ready(user.sub, body.turn),
    );
  }

  @Post("final")
  @HttpCode(HttpStatus.OK)
  answerFinal(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: answerFinalWordRequestSchema })
    body: AnswerFinalWordRequest,
  ): Promise<GameState> {
    return this.games.playStones(user.sub, roomId, (stones, find) =>
      stones.answerFinal(user.sub, body, find),
    );
  }

  @Post("heard")
  @HttpCode(HttpStatus.OK)
  async heard(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: readHeardRequestSchema }) body: ReadHeardRequest,
  ): Promise<ReadHeardResponse> {
    await this.games.playStones(user.sub, roomId, () => {});
    const dictionary = await this.dictionary.load();
    const { words } = await this.library.load();
    return {
      readings: readHeard(
        body.candidates,
        (text) => dictionary.find(text),
        words,
      ),
    };
  }
}
