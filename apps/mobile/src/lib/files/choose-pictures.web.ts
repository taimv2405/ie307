type ChooseOptions = {
  multiple?: boolean;
  /** Phones then open their camera; computers still show the dialog. */
  fromCamera?: boolean;
};

/** Opens the file dialog of the browser. Empty when it was closed again. */
export function choosePictures({
  multiple = false,
  fromCamera = false,
}: ChooseOptions = {}): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.multiple = multiple;
    if (fromCamera) input.capture = "environment";
    input.onchange = () => resolve([...(input.files ?? [])]);
    input.oncancel = () => resolve([]);
    input.click();
  });
}
