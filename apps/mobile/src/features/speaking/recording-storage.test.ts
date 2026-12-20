import {
  deleteSavedRecording,
  getSavedRecording,
  saveRecording,
} from "./recording-storage";

jest.mock("expo-file-system", () => {
  const files = new Map<string, number>();
  class Directory {
    uri: string;
    constructor(...parts: string[]) {
      this.uri = parts.join("/");
    }
    create() {}
  }
  class File {
    uri: string;
    constructor(parent: string | Directory, name?: string) {
      this.uri = typeof parent === "string" ? parent : parent.uri + "/" + name;
    }
    get name() {
      return this.uri.split("/").pop() ?? "";
    }
    get exists() {
      return files.has(this.uri);
    }
    get size() {
      return files.get(this.uri) ?? 0;
    }
    delete() {
      files.delete(this.uri);
    }
    copySync(target: File) {
      files.set(target.uri, this.size);
    }
    moveSync(target: File) {
      this.copySync(target);
      this.delete();
      this.uri = target.uri;
    }
  }
  return { Directory, File, Paths: { document: "document" }, files };
});

const { files } = jest.requireMock<{ files: Map<string, number> }>(
  "expo-file-system",
);
const source = "cache/take.m4a";

beforeEach(() => {
  files.clear();
  files.set(source, 1024);
});

it("saves a copy, reloads it and deletes only the saved file", () => {
  expect(getSavedRecording("phrase-1")).toBeNull();
  const uri = saveRecording("phrase-1", source);
  expect(getSavedRecording("phrase-1")).toBe(uri);
  expect(files.get(uri)).toBe(1024);
  expect(files.has(source)).toBe(true);
  expect(getSavedRecording("phrase-2")).toBeNull();
  deleteSavedRecording("phrase-1");
  expect(getSavedRecording("phrase-1")).toBeNull();
  expect(files.has(source)).toBe(true);
});

it("does not overwrite an existing saved recording", () => {
  const uri = saveRecording("phrase-1", source);
  files.set(source, 2048);
  expect(() => saveRecording("phrase-1", source)).toThrow();
  expect(files.get(uri)).toBe(1024);
});

it("rejects invalid IDs and missing, empty or oversized files", () => {
  expect(() => saveRecording("../escape", source)).toThrow();
  expect(() => saveRecording("phrase-1", "missing.m4a")).toThrow();
  files.set(source, 0);
  expect(() => saveRecording("phrase-1", source)).toThrow();
  files.set(source, 10 * 1024 * 1024 + 1);
  expect(() => saveRecording("phrase-1", source)).toThrow();
});
