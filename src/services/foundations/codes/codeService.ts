// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
export type CodeLanguage = "csharp" | "python";

export interface ICodeService {
    generateCode(documentJson: string, language: CodeLanguage): string;
}

// Code generation reaches no resource, so like ReturnService this foundation holds no broker.
export class CodeService implements ICodeService {
    public generateCode(documentJson: string, language: CodeLanguage): string {
        const document = documentJson.trimEnd();

        return language === "csharp" ? csharp(document) : python(document);
    }
}

// Both libraries compose the same document (FromJson, from_json), so the code is the document
// plus what only code can say: the tools.
function csharp(document: string): string {
    return [
        "// dotnet add package Standard.Agents",
        "using Standard.Agents;",
        "",
        "string document = \"\"\"",
        document,
        "\"\"\";",
        "",
        "var agent = StandardAgent.FromJson(document);",
        "    // .Tool(new YourTool())    tools are code, and chain after the document",
        "",
        "string answer = await agent.ProcessPromptAsync(\"Hello\");",
        "Console.WriteLine(answer);",
        ""
    ].join("\n");
}

function python(document: string): string {
    return [
        "# pip install the-standard-agent",
        "import asyncio",
        "",
        "from standard_agents import StandardAgent",
        "",
        "DOCUMENT = r\"\"\"",
        document,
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
}
