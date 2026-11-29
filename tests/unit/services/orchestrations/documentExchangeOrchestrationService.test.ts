// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { describe, expect, it, vi } from "vitest";
import { YamlBroker } from "../../../../src/brokers/serializations/yamlBroker";
import type { AgentDocument } from "../../../../src/models/documents/agentDocument";
import type { ICodeService } from "../../../../src/services/foundations/codes/codeService";
import { DocumentSerializationService } from "../../../../src/services/foundations/documentSerializations/documentSerializationService";
import type { IDraftService } from "../../../../src/services/foundations/drafts/draftService";
import { DocumentExchangeOrchestrationService } from "../../../../src/services/orchestrations/exchanges/documentExchangeOrchestrationService";

const document: AgentDocument = { name: "teller", ruleGate: ["password"] };
const json = JSON.stringify(document, null, 2) + "\n";

const create = (draft: string | null = null) => {
    const codeService: ICodeService = { generateCode: vi.fn((text, language) => `${language}:${text}`) };
    const draftService: IDraftService = { retrieveDraft: vi.fn(() => draft), saveDraft: vi.fn() };
    const service = new DocumentExchangeOrchestrationService(
        new DocumentSerializationService(new YamlBroker()), codeService, draftService);

    return { service, codeService, draftService };
};

describe("DocumentExchangeOrchestrationService", () => {
    it.each([
        ["json", json],
        ["yaml", "name: teller\nruleGate:\n  - password\n"],
        ["csharp", `csharp:${json}`],
        ["python", `python:${json}`]
    ] as const)("ShouldExportTheDocumentAs %s", (format, expectedText) => {
        // given
        const { service } = create();

        // when
        const actualText = service.exportDocument(document, format);

        // then
        expect(actualText).toBe(expectedText);
    });

    it("ShouldImportWhatItExports", () => {
        // given
        const { service } = create();

        // when
        const fromJson = service.importDocument(service.exportDocument(document, "json"));
        const fromYaml = service.importDocument(service.exportDocument(document, "yaml"));

        // then
        expect(fromJson).toEqual(document);
        expect(fromYaml).toEqual(document);
    });

    it("ShouldKeepAndRetrieveTheDraftAsJson", () => {
        // given
        const { service, draftService } = create(json);

        // when
        service.keepDraft(document);
        const actualDraft = service.retrieveDraft();

        // then
        expect(draftService.saveDraft).toHaveBeenCalledWith(json);
        expect(actualDraft).toEqual(document);
    });

    it("ShouldStartFreshWhenTheDraftIsUnreadable", () => {
        // given
        const { service } = create("[not, an agent");

        // when
        const actualDraft = service.retrieveDraft();

        // then
        expect(actualDraft).toBeNull();
    });
});
