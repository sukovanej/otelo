import { readFileSync, writeFileSync } from "node:fs";

const SCHEMA_HEADER = `// Generated from openapi.json by generate.ts; \`mise run api:generate\`
// writes it again. Do not edit it by hand.

`;

const SPEC_URL = new URL("openapi.json", import.meta.url);
const SCHEMA_URL = new URL("src/schema.ts", import.meta.url);

const INDENT = "    ";
const SCHEMA_REF_PREFIX = "#/components/schemas/";
const HTTP_METHODS = ["get", "put", "post", "delete", "options", "head", "patch", "trace"] as const;
const PARAMETER_LOCATIONS = ["query", "header", "path", "cookie"] as const;
const IDENTIFIER_PATTERN = /^[A-Za-z_$][\w$]*$/;
const PRIMITIVE_TYPES: Record<PrimitiveSchemaType, string> = {
  null: "null",
  boolean: "boolean",
  integer: "number",
  number: "number",
  string: "string",
};

interface OpenApiSpec {
  readonly paths: Readonly<Record<string, PathItem>>;
  readonly components: Components;
}

interface Components {
  readonly schemas: Readonly<Record<string, SchemaObject>>;
}

type PathItem = Readonly<Partial<Record<HttpMethod, Operation>>>;

type HttpMethod = (typeof HTTP_METHODS)[number];

interface Operation {
  readonly operationId: string;
  readonly summary?: string;
  readonly description?: string;
  readonly parameters?: ReadonlyArray<Parameter>;
  readonly requestBody?: RequestBody;
  readonly responses: Readonly<Record<string, Response>>;
}

interface Parameter {
  readonly name: string;
  readonly in: ParameterLocation;
  readonly description?: string;
  readonly required: boolean;
  readonly schema: SchemaObject;
}

type ParameterLocation = (typeof PARAMETER_LOCATIONS)[number];

interface RequestBody {
  readonly required?: boolean;
  readonly content: Content;
}

interface Response {
  readonly description?: string;
  readonly content?: Content;
}

type Content = Readonly<Record<string, MediaType>>;

interface MediaType {
  readonly schema: SchemaObject;
}

interface SchemaObject {
  readonly $ref?: string;
  readonly type?: SchemaType | ReadonlyArray<SchemaType>;
  readonly format?: string;
  readonly description?: string;
  readonly enum?: ReadonlyArray<string>;
  readonly oneOf?: ReadonlyArray<SchemaObject>;
  readonly allOf?: ReadonlyArray<SchemaObject>;
  readonly items?: SchemaObject;
  readonly properties?: Readonly<Record<string, SchemaObject>>;
  readonly required?: ReadonlyArray<string>;
  readonly additionalProperties?: SchemaObject;
}

type SchemaType = PrimitiveSchemaType | "array" | "object";

type PrimitiveSchemaType = "null" | "boolean" | "integer" | "number" | "string";

interface ComponentScope {
  readonly name: string;
  readonly selfArraySchemas: Set<string>;
}

export function generateSchema(): string {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the daemon writes openapi.json
  const spec = JSON.parse(readFileSync(SPEC_URL, "utf8")) as OpenApiSpec;
  const selfArraySchemas = new Set<string>();
  const sections = [
    `export interface paths {\n${renderPaths(spec.paths)}\n}`,
    "export type webhooks = Record<string, never>;",
    `export interface components {\n${renderComponents(spec.components, selfArraySchemas)}\n}`,
    "export type $defs = Record<string, never>;",
    `export interface operations {\n${renderOperations(spec.paths)}\n}`,
    ...[...selfArraySchemas].map(
      (schemaName) =>
        `type ${toArrayAliasName(schemaName)} = components["schemas"]["${schemaName}"][];`,
    ),
  ];
  return `${SCHEMA_HEADER}${sections.join("\n")}\n`;
}

export function readWrittenSchema(): string {
  return readFileSync(SCHEMA_URL, "utf8");
}

function renderPaths(paths: OpenApiSpec["paths"]): string {
  return Object.entries(paths)
    .map(([path, pathItem]) => {
      const members = [
        renderMember([], `parameters: ${renderNeverParameters(2)};`, 2),
        ...HTTP_METHODS.map((method) => {
          const operation = pathItem[method];
          if (operation === undefined) return renderMember([], `${method}?: never;`, 2);
          return renderMember(
            describeOperation(operation),
            `${method}: operations["${operation.operationId}"];`,
            2,
          );
        }),
      ];
      return renderMember([], `${JSON.stringify(path)}: ${renderBlock(members, 1)};`, 1);
    })
    .join("\n");
}

function renderNeverParameters(depth: number): string {
  return renderBlock(
    PARAMETER_LOCATIONS.map((location) => renderMember([], `${location}?: never;`, depth + 1)),
    depth,
  );
}

function renderComponents(components: Components, selfArraySchemas: Set<string>): string {
  const schemas = Object.entries(components.schemas).map(([name, schema]) =>
    renderMember(
      describeSchema(schema),
      `${renderKey(name)}: ${renderType(schema, 2, { name, selfArraySchemas })};`,
      2,
    ),
  );
  const members = [
    renderMember([], `schemas: ${renderBlock(schemas, 1)};`, 1),
    ...["responses", "parameters", "requestBodies", "headers", "pathItems"].map((section) =>
      renderMember([], `${section}: never;`, 1),
    ),
  ];
  return members.join("\n");
}

function renderOperations(paths: OpenApiSpec["paths"]): string {
  return Object.values(paths)
    .flatMap((pathItem) => HTTP_METHODS.flatMap((method) => pathItem[method] ?? []))
    .map((operation) =>
      renderMember(
        [],
        `${renderKey(operation.operationId)}: ${renderBlock(
          [
            renderMember([], `parameters: ${renderParameters(operation.parameters ?? [])};`, 2),
            renderRequestBody(operation.requestBody),
            renderMember([], `responses: ${renderResponses(operation.responses)};`, 2),
          ],
          1,
        )};`,
        1,
      ),
    )
    .join("\n");
}

function renderParameters(parameters: ReadonlyArray<Parameter>): string {
  return renderBlock(
    PARAMETER_LOCATIONS.map((location) => {
      const located = parameters.filter((parameter) => parameter.in === location);
      if (located.length === 0) return renderMember([], `${location}?: never;`, 3);
      const fields = located.map((parameter) =>
        renderMember(
          describeText(parameter.description),
          `${renderKey(parameter.name)}${parameter.required ? "" : "?"}: ${renderType(parameter.schema, 4)};`,
          4,
        ),
      );
      const isRequired = located.some((parameter) => parameter.required);
      return renderMember([], `${location}${isRequired ? "" : "?"}: ${renderBlock(fields, 3)};`, 3);
    }),
    2,
  );
}

function renderRequestBody(requestBody: RequestBody | undefined): string {
  if (requestBody === undefined) return renderMember([], "requestBody?: never;", 2);
  const content = renderMember([], `content: ${renderContent(requestBody.content, 3)};`, 3);
  return renderMember(
    [],
    `requestBody${requestBody.required === true ? "" : "?"}: ${renderBlock([content], 2)};`,
    2,
  );
}

function renderResponses(responses: Operation["responses"]): string {
  const members = Object.entries(responses).map(([status, response]) => {
    const headers = renderMember(
      [],
      `headers: ${renderBlock([renderMember([], "[name: string]: unknown;", 5)], 4)};`,
      4,
    );
    const content =
      response.content === undefined
        ? renderMember([], "content?: never;", 4)
        : renderMember([], `content: ${renderContent(response.content, 4)};`, 4);
    return renderMember(
      describeText(response.description),
      `${status}: ${renderBlock([headers, content], 3)};`,
      3,
    );
  });
  return renderBlock(members, 2);
}

function renderContent(content: Content, depth: number): string {
  return renderBlock(
    Object.entries(content).map(([mediaType, { schema }]) =>
      renderMember(
        [],
        `${JSON.stringify(mediaType)}: ${renderType(schema, depth + 1)};`,
        depth + 1,
      ),
    ),
    depth,
  );
}

function renderType(schema: SchemaObject, depth: number, scope?: ComponentScope): string {
  if (schema.$ref !== undefined) return renderSchemaRef(schema.$ref);
  if (schema.oneOf !== undefined) {
    return joinUnion(
      schema.oneOf.map((member) => {
        const rendered = renderType(member, depth, scope);
        return member.allOf === undefined ? rendered : `(${rendered})`;
      }),
    );
  }
  if (schema.allOf !== undefined) {
    return schema.allOf.map((member) => renderType(member, depth, scope)).join(" & ");
  }
  if (schema.enum !== undefined) {
    return schema.enum.map((value) => JSON.stringify(value)).join(" | ");
  }
  const { type } = schema;
  if (typeof type === "object") {
    return joinUnion(type.map((member) => renderType({ ...schema, type: member }, depth, scope)));
  }
  if (type === undefined) {
    throw new Error(`generate.ts cannot write the schema ${JSON.stringify(schema)}`);
  }
  if (type === "array") return renderArrayType(schema, depth, scope);
  if (type === "object") return renderObjectType(schema, depth, scope);
  return PRIMITIVE_TYPES[type];
}

function renderArrayType(schema: SchemaObject, depth: number, scope?: ComponentScope): string {
  const { items } = schema;
  if (items === undefined) {
    throw new Error(`generate.ts cannot write an array without items: ${JSON.stringify(schema)}`);
  }
  if (scope !== undefined && items.$ref === `${SCHEMA_REF_PREFIX}${scope.name}`) {
    scope.selfArraySchemas.add(scope.name);
    return toArrayAliasName(scope.name);
  }
  const rendered = renderType(items, depth, scope);
  return isUnionOrIntersection(items) ? `(${rendered})[]` : `${rendered}[]`;
}

function renderObjectType(schema: SchemaObject, depth: number, scope?: ComponentScope): string {
  const required = new Set(schema.required ?? []);
  const members = Object.entries(schema.properties ?? {}).map(([name, property]) =>
    renderMember(
      describeSchema(property),
      `${renderKey(name)}${required.has(name) ? "" : "?"}: ${renderType(property, depth + 1, scope)};`,
      depth + 1,
    ),
  );
  if (schema.additionalProperties !== undefined) {
    members.push(
      renderMember(
        [],
        `[key: string]: ${renderType(schema.additionalProperties, depth + 1, scope)};`,
        depth + 1,
      ),
    );
  }
  if (members.length === 0) {
    throw new Error(`generate.ts cannot write an object without fields: ${JSON.stringify(schema)}`);
  }
  return renderBlock(members, depth);
}

function renderSchemaRef(ref: string): string {
  if (!ref.startsWith(SCHEMA_REF_PREFIX)) {
    throw new Error(`generate.ts cannot follow the reference ${ref}`);
  }
  return `components["schemas"]["${ref.slice(SCHEMA_REF_PREFIX.length)}"]`;
}

function joinUnion(members: ReadonlyArray<string>): string {
  return [...new Set(members)].join(" | ");
}

function renderBlock(members: ReadonlyArray<string>, depth: number): string {
  return `{\n${members.join("\n")}\n${INDENT.repeat(depth)}}`;
}

function renderMember(comment: ReadonlyArray<string>, declaration: string, depth: number): string {
  const indent = INDENT.repeat(depth);
  const lines = comment.flatMap((part) =>
    part.split(/\r?\n/).map((line, index) => (index === 0 ? line : `${INDENT}${line}`)),
  );
  if (lines.length === 0) return `${indent}${declaration}`;
  if (lines.length === 1) return `${indent}/** ${lines[0]} */\n${indent}${declaration}`;
  const body = lines.map((line) => `${indent} * ${line}`.trimEnd()).join("\n");
  return `${indent}/**\n${body}\n${indent} */\n${indent}${declaration}`;
}

function renderKey(name: string): string {
  return IDENTIFIER_PATTERN.test(name) ? name : JSON.stringify(name);
}

function describeOperation(operation: Operation): ReadonlyArray<string> {
  return [
    ...(operation.summary === undefined ? [] : [operation.summary]),
    ...describeText(operation.description),
  ];
}

function describeSchema(schema: SchemaObject): ReadonlyArray<string> {
  const { type } = schema;
  const enumType = typeof type === "object" ? type.join("|") : (type ?? "unknown");
  return [
    ...(schema.format === undefined ? [] : [`Format: ${schema.format}`]),
    ...describeText(schema.description),
    ...(schema.enum === undefined ? [] : [`@enum {${enumType}}`]),
  ];
}

function describeText(description: string | undefined): ReadonlyArray<string> {
  return description === undefined || description === "" ? [] : [`@description ${description}`];
}

function isUnionOrIntersection(schema: SchemaObject): boolean {
  return (
    schema.oneOf !== undefined ||
    schema.allOf !== undefined ||
    (schema.enum?.length ?? 0) > 1 ||
    typeof schema.type === "object"
  );
}

function toArrayAliasName(schemaName: string): string {
  return `ArrayOf${schemaName}`;
}

if (import.meta.main) {
  writeFileSync(SCHEMA_URL, generateSchema());
}
