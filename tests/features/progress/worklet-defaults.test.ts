import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

/**
 * A worklet (a function marked "worklet", run on the UI thread) is copied
 * there with only the names its body uses — never those its parameters'
 * defaults use — and only the functions that are worklets themselves. A
 * default that names something, or a call to a plain function, is undefined
 * there, and throws as the frame's drawn. So no worklet in Progress may do either.
 */
const ROOT = join(__dirname, "../../../src/features/progress");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

function isWorklet(node: ts.Node): node is ts.FunctionLikeDeclaration {
  if (
    !ts.isFunctionDeclaration(node) &&
    !ts.isArrowFunction(node) &&
    !ts.isFunctionExpression(node)
  ) {
    return false;
  }
  const first = node.body && ts.isBlock(node.body) ? node.body.statements[0] : undefined;
  return (
    first !== undefined &&
    ts.isExpressionStatement(first) &&
    ts.isStringLiteral(first.expression) &&
    first.expression.text === "worklet"
  );
}

function namesUsed(node: ts.Node): string[] {
  if (ts.isIdentifier(node)) return [node.text];
  const found: string[] = [];
  node.forEachChild((child) => found.push(...namesUsed(child)));
  return found;
}

function defaultsNamingSomething(file: string): string[] {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (isWorklet(node)) {
      for (const parameter of node.parameters) {
        if (parameter.initializer && namesUsed(parameter.initializer).length > 0) {
          found.push(`${file}: ${parameter.getText(source)}`);
        }
      }
    }
    node.forEachChild(visit);
  };
  visit(source);
  return found;
}

/** Every function in Progress declared by name, and whether it's a worklet. */
function declaredFunctions(): Map<string, boolean> {
  const found = new Map<string, boolean>();
  for (const file of sourceFiles(ROOT)) {
    const source = ts.createSourceFile(
      file,
      readFileSync(file, "utf8"),
      ts.ScriptTarget.Latest,
      true,
    );
    const visit = (node: ts.Node) => {
      if (ts.isFunctionDeclaration(node) && node.name) {
        found.set(node.name.text, (found.get(node.name.text) ?? false) || isWorklet(node));
      }
      node.forEachChild(visit);
    };
    visit(source);
  }
  return found;
}

/** Calls, inside worklets, to a function of Progress's that isn't one: the UI thread wouldn't have it. */
function callsOffThread(file: string, functions: Map<string, boolean>): string[] {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  const found: string[] = [];
  const inside = (node: ts.Node) => {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      const name = node.expression.text;
      if (functions.get(name) === false) found.push(`${file}: ${name}()`);
    }
    node.forEachChild(inside);
  };
  const visit = (node: ts.Node) => {
    if (isWorklet(node)) {
      // Names the worklet defines itself are its own, whatever a function elsewhere is called.
      const own = new Set<string>();
      const collect = (child: ts.Node) => {
        if (
          (ts.isVariableDeclaration(child) || ts.isFunctionDeclaration(child)) &&
          child.name &&
          ts.isIdentifier(child.name)
        ) {
          own.add(child.name.text);
        }
        child.forEachChild(collect);
      };
      node.body?.forEachChild(collect);
      const before = found.length;
      node.body?.forEachChild(inside);
      const theirs = found
        .splice(before)
        .filter((call) => !own.has(call.slice(call.lastIndexOf(" ") + 1, -2)));
      found.push(...theirs);
    } else node.forEachChild(visit);
  };
  visit(source);
  return found;
}

describe("Progress's worklets", () => {
  it("never call a function of Progress's that isn't a worklet too", () => {
    const functions = declaredFunctions();
    expect(sourceFiles(ROOT).flatMap((file) => callsOffThread(file, functions))).toEqual([]);
  });

  it("never take a default that names something, which the UI thread wouldn't have", () => {
    expect(sourceFiles(ROOT).flatMap(defaultsNamingSomething)).toEqual([]);
  });
});
