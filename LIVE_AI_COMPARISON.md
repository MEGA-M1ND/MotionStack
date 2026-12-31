# Targeted failure-recovery comparison

| ID | Category | Original prompt | Local Story | First live response | After repair |
|---|---|---|---|---|---|
| [1](LIVE_AI_OUTPUTS/1.json) | everyday | Why does my phone still know where I am with mobile data off? | Rejected in 1.331 ms | Not run | Not reached |
| [12](LIVE_AI_OUTPUTS/12.json) | architecture | How does a database move to a new server with almost no downtime? | Rejected in 0.341 ms | Not run | Not reached |
| [22](LIVE_AI_OUTPUTS/22.json) | agents | Can a chatbot answer from a handbook revised this morning? | Rejected in 0.052 ms | Not run | Not reached |
| [32](LIVE_AI_OUTPUTS/32.json) | business | What happens to a holiday request if my boss is away? | Rejected in 0.154 ms | Not run | Not reached |
| [41](LIVE_AI_OUTPUTS/41.json) | engineering | How does a greenhouse know when to open its vents? | Rejected in 0.06 ms | Not run | Not reached |

Local Story returned no project in all five cases. Times are single local invocation measurements including initialization effects. No live success rate, semantic recovery rate or cost per accepted result can be estimated. A repair would belong to the same paid chain as the first response. No human evaluation took place.
