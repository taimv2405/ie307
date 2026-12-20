"""Inspect installed reliability implementation without loading inference models."""
import ast
from importlib.metadata import distribution
from pathlib import Path

def main():
    dist = distribution("openpronounce")
    print("OpenPronounce version:", dist.version)
    for entry in dist.files or []:
        if not str(entry).startswith("openpronounce/") or entry.suffix != ".py":
            continue
        path = Path(dist.locate_file(entry))
        source = path.read_text(encoding="utf-8")
        if not any(term in source.lower() for term in ("reliable", "reliability")):
            continue
        print("\nFILE:", entry)
        tree = ast.parse(source)
        lines = source.splitlines()
        for node in ast.walk(tree):
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                body = ast.get_source_segment(source, node) or ""
                if any(term in body.lower() for term in ("reliable", "reliability")):
                    print(f"\nFUNCTION {node.name}, lines {node.lineno}-{node.end_lineno}")
                    print("\n".join(f"{i+1}: {lines[i]}" for i in range(node.lineno-1, node.end_lineno)))
if __name__ == "__main__":
    main()
