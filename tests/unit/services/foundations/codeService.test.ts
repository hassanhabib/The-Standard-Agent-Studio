// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { describe, expect, it } from "vitest";
import { CodeService } from "../../../../src/services/foundations/codes/codeService";

const documentJson = '{\n  "name": "teller"\n}\n';

describe("CodeService", () => {
    it("ShouldGenerateCSharpThatComposesTheDocument", () => {
        // given
        const service = new CodeService();

        const expectedCode = [
            "// dotnet add package Standard.Agents",
            "using Standard.Agents;",
            "",
            "string document = \"\"\"",
            "{",
            "  \"name\": \"teller\"",
            "}",
            "\"\"\";",
            "",
            "var agent = StandardAgent.FromJson(document);",
            "    // .Tool(new YourTool())    tools are code, and chain after the document",
            "",
            "string answer = await agent.ProcessPromptAsync(\"Hello\");",
            "Console.WriteLine(answer);",
            ""
        ].join("\n");

        // when
        const actualCode = service.generateCode(documentJson, "csharp");

        // then
        expect(actualCode).toBe(expectedCode);
    });

    it("ShouldGeneratePythonThatComposesTheDocument", () => {
        // given
        const service = new CodeService();

        const expectedCode = [
            "# pip install the-standard-agent",
            "import asyncio",
            "",
            "from standard_agents import StandardAgent",
            "",
            "DOCUMENT = r\"\"\"",
            "{",
            "  \"name\": \"teller\"",
            "}",
            "\"\"\"",
            "",
            "",
            "async def main() -> None:",
            "    agent = StandardAgent.from_json(DOCUMENT)",
            "    # agent.tool(YourTool())    tools are code, and chain after the document",
            "",
            "    print(await agent.process_prompt(\"Hello\"))",
            "",
            "",
            "asyncio.run(main())",
            ""
        ].join("\n");

        // when
        const actualCode = service.generateCode(documentJson, "python");

        // then
        expect(actualCode).toBe(expectedCode);
    });
});
