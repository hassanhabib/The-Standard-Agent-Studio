# A fleet of agents in containers

One image, one agent per container: `Standard.Agents.Host` built from The Standard Agent's
source at a pinned commit, serving the agent document named by `AGENT` on port 8080.

| Agent | Port | What it shows on the map |
|---|---|---|
| `scout` | 5101 | Knowledge recalled, a rule gate, redaction, an audit trail |
| `ranger` | 5102 | Knowledge recalled, a rule gate |
| `warden` | 5103 | A stricter gate (`password`, `secret`), redaction, an audit trail |

## Run it

The model key arrives in the environment only. The agent document that carries it is written
inside the container when it starts, and never leaves it.

```bash
export PEERLLM_API_KEY=...        # never commit it
docker compose up -d --build
```

`PEERLLM_MODEL` picks the model, `LLooMA2.0` by default. Then watch `http://<machine>:5101`,
`:5102` and `:5103` from the Studio's Live Fleet.

## Agents in documents

`agents/*.json` are agent documents with `${PEERLLM_API_KEY}` and `${PEERLLM_MODEL}` where the
key and the model go. `Knowledge/` is the folder the agents recall from.
