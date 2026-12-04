import type { CompiledTool } from '../types/index.ts';
import { satisfiesRule, schemaRules } from '../verifier/pbtFuzzer.ts';

/** Throws before browser execution when an MCP call violates its compiled schema. */
export function assertToolArguments(tool: CompiledTool, args: Record<string, unknown>): void {
  if (!args || typeof args !== 'object' || Array.isArray(args)) {
    throw new Error(`Arguments for ${tool.name} must be an object`);
  }
  const properties = schemaRules(tool);
  const required = (tool.inputSchema.required ?? []) as string[];
  const allowed = new Set(Object.keys(properties));

  if (tool.inputSchema.additionalProperties === false) {
    for (const name of Object.keys(args)) {
      if (!allowed.has(name)) throw new Error(`Unknown argument ${name} for ${tool.name}`);
    }
  }
  for (const name of required) {
    if (args[name] === undefined) throw new Error(`Argument ${name} is required for ${tool.name}`);
  }
  for (const [name, value] of Object.entries(args)) {
    if (value === undefined || !allowed.has(name)) continue;
    if (!satisfiesRule(value, properties[name])) {
      throw new Error(`Argument ${name} violates the schema for ${tool.name}`);
    }
  }
}
