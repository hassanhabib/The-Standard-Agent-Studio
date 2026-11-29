// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { describe, expect, it, vi } from "vitest";
import { YamlBroker, type IYamlBroker } from "../../../../src/brokers/serializations/yamlBroker";
import type { AgentDocument } from "../../../../src/models/documents/agentDocument";
import {
    DocumentSerializationValidationException,
    InvalidAgentDocumentTextException
} from "../../../../src/models/documents/exceptions";
import { DocumentSerializationService } from "../../../../src/services/foundations/documentSerializations/documentSerializationService";

const randomDocument = (): AgentDocument => ({
    name: "teller",
    brain: { apiUrl: "http://localhost:11434/v1/", model: "LLooMA2.0" },
    ruleGate: ["password"]
});

const createYamlBroker = (): IYamlBroker => ({
    stringifyYaml: vi.fn(() => "name: teller\n"),
    parseYaml: vi.fn(() => randomDocument())
});

describe("DocumentSerializationService", () => {
    it("ShouldSerializeDocumentToJson", () => {
        // given
        const document = randomDocument();
        const yamlBroker = createYamlBroker();
        const service = new DocumentSerializationService(yamlBroker);
        const expectedText = JSON.stringify(document, null, 2) + "\n";

        // when
        const actualText = service.serializeDocument(document, "json");

        // then
        expect(actualText).toBe(expectedText);
        expect(yamlBroker.stringifyYaml).not.toHaveBeenCalled();
    });

    it("ShouldSerializeDocumentToYaml", () => {
        // given
        const document = randomDocument();
        const yamlBroker = createYamlBroker();
        const service = new DocumentSerializationService(yamlBroker);

        // when
        const actualText = service.serializeDocument(document, "yaml");

        // then
        expect(actualText).toBe("name: teller\n");
        expect(yamlBroker.stringifyYaml).toHaveBeenCalledWith(document);
    });

    it("ShouldDeserializeJsonWithoutYaml", () => {
        // given
        const document = randomDocument();
        const yamlBroker = createYamlBroker();
        const service = new DocumentSerializationService(yamlBroker);

        // when
        const actualDocument = service.deserializeDocument(JSON.stringify(document));

        // then
        expect(actualDocument).toEqual(document);
        expect(yamlBroker.parseYaml).not.toHaveBeenCalled();
    });

    it("ShouldDeserializeYamlWhenTheTextIsNotJson", () => {
        // given
        const yamlText = "name: teller\nruleGate:\n  - password\n";
        const yamlBroker = createYamlBroker();
        const service = new DocumentSerializationService(yamlBroker);

        // when
        const actualDocument = service.deserializeDocument(yamlText);

        // then
        expect(actualDocument).toEqual(randomDocument());
        expect(yamlBroker.parseYaml).toHaveBeenCalledWith(yamlText);
    });

    it.each([
        ["[\"brain\"]", "An agent document is one object, with one key per capability."],
        ["just words", "An agent document is one object, with one key per capability."],
        ["name: [unclosed", "This is neither JSON nor YAML that can be read."]
    ])("ShouldThrowValidationExceptionOnDeserializeIfTextIsNotAnAgentDocument %#", (text, expectedMessage) => {
        // given
        const service = new DocumentSerializationService(new YamlBroker());

        // when
        const deserializeAction = () => service.deserializeDocument(text);

        // then
        expect(deserializeAction).toThrow(DocumentSerializationValidationException);

        try {
            deserializeAction();
        } catch (error) {
            const inner = (error as DocumentSerializationValidationException).innerException;
            expect(inner).toBeInstanceOf(InvalidAgentDocumentTextException);
            expect(inner!.message).toBe(expectedMessage);
        }
    });
});
