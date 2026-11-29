// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { FileBroker } from "../brokers/files/fileBroker";
import { YamlBroker } from "../brokers/serializations/yamlBroker";
import { StorageBroker } from "../brokers/storages/storageBroker";
import { CodeService } from "../services/foundations/codes/codeService";
import { DocumentSerializationService } from "../services/foundations/documentSerializations/documentSerializationService";
import { DraftService } from "../services/foundations/drafts/draftService";
import { DocumentExchangeOrchestrationService } from "../services/orchestrations/exchanges/documentExchangeOrchestrationService";

// Composition, and nothing else: the views reach the builder only through this client.
export function createBuilderClient() {
    const exchanges = new DocumentExchangeOrchestrationService(
        new DocumentSerializationService(new YamlBroker()),
        new CodeService(),
        new DraftService(new StorageBroker()));

    return { exchanges, files: new FileBroker() };
}

export type BuilderClient = ReturnType<typeof createBuilderClient>;
