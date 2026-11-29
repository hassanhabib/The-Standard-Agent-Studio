// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { describe, expect, it, vi } from "vitest";
import type { IStorageBroker } from "../../../../src/brokers/storages/storageBroker";
import { DraftService } from "../../../../src/services/foundations/drafts/draftService";

const draftKey = "standard-agent-visual-builder.draft";

describe("DraftService", () => {
    it("ShouldSaveAndRetrieveTheDraft", () => {
        // given
        const stored = new Map<string, string>();
        const storageBroker: IStorageBroker = {
            selectItem: vi.fn(key => stored.get(key) ?? null),
            insertItem: vi.fn((key, value) => { stored.set(key, value); })
        };

        const service = new DraftService(storageBroker);

        // when
        service.saveDraft("{\"name\":\"teller\"}");
        const actualDraft = service.retrieveDraft();

        // then
        expect(actualDraft).toBe("{\"name\":\"teller\"}");
        expect(storageBroker.insertItem).toHaveBeenCalledWith(draftKey, "{\"name\":\"teller\"}");
        expect(storageBroker.selectItem).toHaveBeenCalledWith(draftKey);
    });

    // Storage is a per-viewer convenience: a private window that refuses it still builds agents.
    it("ShouldBuildWithoutADraftWhenStorageRefuses", () => {
        // given
        const storageBroker: IStorageBroker = {
            selectItem: vi.fn(() => { throw new Error("SecurityError"); }),
            insertItem: vi.fn(() => { throw new Error("QuotaExceededError"); })
        };

        const service = new DraftService(storageBroker);

        // when
        const saveAction = () => service.saveDraft("{}");
        const actualDraft = service.retrieveDraft();

        // then
        expect(saveAction).not.toThrow();
        expect(actualDraft).toBeNull();
    });
});
