# Educational models

Forward playback advances only new events. Backward seeks and changed settings reconstruct the run. Controls apply retroactively. SVG packets illustrate routes and do not represent individual measured requests.

- Load and queue models receive one item every 1/rate seconds. Each worker serves one item in 1/speed seconds. Completions precede simultaneous arrivals. Round robin skips busy and disabled workers. FIFO overflow is rejected. All servers down rejects immediately while paused consumers allow buffering. Received equals completed plus active plus queued plus rejected. Assigned latency includes scheduled completions. Utilization is instantaneous.
- Cache lookups cycle through keys. Entries expire at TTL and FIFO evicts the oldest insertion. Hits cost 1 ms. Miss cost is configurable. Lookups are sequential without concurrency.
- Internet experiments assume independent clients and fixed initial caches. Delay measures database cost only.
- Retrieval ranks four original excerpts by keyword overlap. Agent decisions simulate an offline lookup with one possible retry and approval. These results are illustrative and do not perform live inference or tool calls.

Disconnecting a pool input rejects arrivals. Removing a dispatcher-to-worker link skips that worker without changing its independent availability switch. With no reachable workers, load requests are rejected and queued messages wait up to buffer capacity. Additional transfers, optional database edges and changes to non-pool diagrams are illustrative. They do not change domain calculations or rewrite narration.
