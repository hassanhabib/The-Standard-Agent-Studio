// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { describe, expect, it } from "vitest";
import { ValidationBroker } from "../../../../src/brokers/validations/validationBroker";
import type { AgentDocument } from "../../../../src/models/documents/agentDocument";
import type { JsonSchema } from "../../../../src/models/schemas/jsonSchema";
import { DocumentValidationService } from "../../../../src/services/foundations/documentValidations/documentValidationService";

const endpoint: JsonSchema = {
    type: "object",
    additionalProperties: false,
    required: ["apiUrl", "model"],
    properties: {
        apiUrl: { type: "string" },
        model: { type: "string" },
        maxTokens: { type: "integer", exclusiveMinimum: 0 }
    }
};

const schema: JsonSchema = {
    type: "object",
    additionalProperties: false,
    properties: {
        name: { anyOf: [{ type: "string" }] },
        brain: { anyOf: [endpoint] },
        skills: { anyOf: [{ type: "string" }, { type: "array", minItems: 1, items: { type: "string" } }] },
        permissions: { anyOf: [{ type: "string", enum: ["Open", "Ask", "Deny"] }] },
        agents: { anyOf: [{ type: "string" }, { type: "array", minItems: 1, items: { anyOf: [{ type: "string" }, { type: "object" }] } }] }
    }
};

// The real validation broker: what is under test is how its verdict reads to a person.
const service = new DocumentValidationService(new ValidationBroker());

describe("DocumentValidationService", () => {
    it("ShouldFindNoIssuesInADocumentThatComposes", () => {
        // given
        const document: AgentDocument = {
            name: "teller",
            brain: { apiUrl: "http://localhost:11434/v1/", model: "LLooMA2.0" },
            skills: ["Skills", "Shared"]
        };

        // when
        const actualIssues = service.validateDocument(schema, document);

        // then
        expect(actualIssues).toEqual([]);
    });

    it("ShouldNameAKeyTheAgentDoesNotKnow", () => {
        // given
        const document: AgentDocument = { buget: { maxTokens: 5 } };

        // when
        const actualIssues = service.validateDocument(schema, document);

        // then
        expect(actualIssues).toEqual([{
            key: "buget",
            path: "/buget",
            message: "\"buget\" is not a key of the agent document, so it refuses to compose."
        }]);
    });

    it("ShouldReportTheShapeTheValueChose", () => {
        // given
        const document: AgentDocument = { brain: { apiUrl: "http://x/", maxTokens: 0, modle: "m" } };

        // when
        const actualIssues = service.validateDocument(schema, document);

        // then
        expect(actualIssues).toEqual([
            { key: "brain", path: "/brain", message: "needs \"model\"." },
            { key: "brain", path: "/brain", message: "has no \"modle\"." },
            { key: "brain", path: "/brain/maxTokens", message: "must be greater than 0." }
        ]);
    });

    it("ShouldReportTheShapesAValueMayTake", () => {
        // given
        const document: AgentDocument = { skills: 7, permissions: "Maybe" };

        // when
        const actualIssues = service.validateDocument(schema, document);

        // then
        expect(actualIssues).toEqual([
            { key: "skills", path: "/skills", message: "must be a string or an array." },
            { key: "permissions", path: "/permissions", message: "must be one of Open, Ask, Deny." }
        ]);
    });

    it("ShouldValidateAnInlineAgentAsAnAgentDocument", () => {
        // given
        const document: AgentDocument = { agents: [{ description: "refunds" }, { name: "billing", buget: 1 }] };

        // when
        const actualIssues = service.validateDocument(schema, document);

        // then
        expect(actualIssues).toEqual([
            { key: "agents", path: "/agents/0", message: "An inline agent needs a \"name\", because a handoff calls agents by name." },
            { key: "agents", path: "/agents/1/buget", message: "\"buget\" is not a key of the agent document, so it refuses to compose." }
        ]);
    });

    it("ShouldReportADocumentThatIsNotAnObject", () => {
        // given
        const document = ["brain"] as unknown as AgentDocument;

        // when
        const actualIssues = service.validateDocument(schema, document);

        // then
        expect(actualIssues).toEqual([{ path: "", message: "An agent document is one JSON object." }]);
    });
});
