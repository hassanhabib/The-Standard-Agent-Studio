// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { FileBroker } from "../brokers/files/fileBroker";
import { ProfileBroker } from "../brokers/profiles/profileBroker";
import { SchemaBroker } from "../brokers/schemas/schemaBroker";
import { YamlBroker } from "../brokers/serializations/yamlBroker";
import { StorageBroker } from "../brokers/storages/storageBroker";
import { ValidationBroker } from "../brokers/validations/validationBroker";
import { CapabilityService } from "../services/foundations/capabilities/capabilityService";
import { CodeService } from "../services/foundations/codes/codeService";
import { DocumentSerializationService } from "../services/foundations/documentSerializations/documentSerializationService";
import { DocumentValidationService } from "../services/foundations/documentValidations/documentValidationService";
import { DraftService } from "../services/foundations/drafts/draftService";
import { ReadinessService } from "../services/foundations/readiness/readinessService";
import { AnatomyOrchestrationService } from "../services/orchestrations/anatomies/anatomyOrchestrationService";
import { DocumentExchangeOrchestrationService } from "../services/orchestrations/exchanges/documentExchangeOrchestrationService";

// Composition, and nothing else: the views reach the builder only through this client.
export function createBuilderClient() {
    const anatomies = new AnatomyOrchestrationService(
        new CapabilityService(new SchemaBroker()),
        new DocumentValidationService(new ValidationBroker()),
        new ReadinessService(new ProfileBroker()));

    const exchanges = new DocumentExchangeOrchestrationService(
        new DocumentSerializationService(new YamlBroker()),
        new CodeService(),
        new DraftService(new StorageBroker()));

    return { anatomies, exchanges, files: new FileBroker() };
}

export type BuilderClient = ReturnType<typeof createBuilderClient>;
