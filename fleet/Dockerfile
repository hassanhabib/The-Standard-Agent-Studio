# ---------------------------------------------------------------
# Copyright (c) Hassan Habib All rights reserved.
# Licensed under the The Standard Software License (TSSL)
# ---------------------------------------------------------------
# One agent per container: The Standard Agent Host, built from source at a pinned commit, serving
# the agent document named by AGENT on port 8080.
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
ARG AGENT_COMMIT=93d318ece3ae09bb2615eb0b2e745d050d272672
RUN git clone https://github.com/hassanhabib/The-Standard-Agent.git /src     && git -C /src checkout ${AGENT_COMMIT}
RUN dotnet publish /src/Standard.Agents.Host -f net10.0 -c Release -o /app/host

FROM mcr.microsoft.com/dotnet/aspnet:10.0
COPY --from=build /app/host /app/host
COPY agents /app/fleet/agents
COPY Knowledge /app/fleet/Knowledge
COPY entrypoint.sh /app/entrypoint.sh
RUN chmod +x /app/entrypoint.sh
EXPOSE 8080
ENTRYPOINT ["/app/entrypoint.sh"]
