import {
  requestWidgetUpdate,
  type WidgetTaskHandlerProps,
} from "react-native-android-widget";

import { renderReviewWidget } from "./review-widget";
import type { WidgetAnswer } from "./widget-review";
import {
  getWidgetState,
  preparePronunciation,
  pronounceCard,
  saveAnswer,
} from "./widget-state";

const WIDGET_NAME = "Review";

const ANSWERS: readonly string[] = [
  "reveal",
  "forgot",
  "hard",
  "good",
] satisfies WidgetAnswer[];

function isAnswer(action: string | undefined): action is WidgetAnswer {
  return action !== undefined && ANSWERS.includes(action);
}

export function updateReviewWidgets() {
  return requestWidgetUpdate({
    widgetName: WIDGET_NAME,
    renderWidget: () => renderReviewWidget(getWidgetState()),
  });
}

export async function handleWidgetTask({
  widgetAction,
  clickAction,
  clickActionData,
  renderWidget,
}: WidgetTaskHandlerProps) {
  if (widgetAction === "WIDGET_DELETED") {
    return;
  }
  if (widgetAction === "WIDGET_CLICK" && clickAction === "pronounce") {
    await pronounceCard(clickActionData?.cardId);
    return;
  }
  if (widgetAction === "WIDGET_CLICK" && isAnswer(clickAction)) {
    saveAnswer(clickActionData?.cardId, clickAction);
    await updateReviewWidgets();
    if (clickAction === "reveal") {
      await preparePronunciation(clickActionData?.cardId);
    }
    return;
  }
  renderWidget(renderReviewWidget(getWidgetState()));
}
