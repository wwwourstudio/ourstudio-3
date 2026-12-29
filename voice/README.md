# Local LiveKit and Axiom planning

Run from the repository root with Node 24.24.0 and Python 3.12. The local
LiveKit Agents session uses the pinned Axiom advisory planner for bounded
clinic, service and catalog questions. It needs no cloud keys.

```sh
uv venv /tmp/ourstudio-voice
uv pip install --python /tmp/ourstudio-voice/bin/python -r voice/requirements.txt
/tmp/ourstudio-voice/bin/python -B -m unittest discover -s voice
/tmp/ourstudio-voice/bin/python -B voice/agent.py
```

Try “catalog”, then answer one question at a time. Use public example
information only. Use “start over” to reset the interview or /quit to end the
session. This standalone text session has no editor connection. It cannot
create projects, authorize a build, or publish. For an actual editable site,
use the web editor and review the plan there.

The dashboard export paired Schedar with a Google realtime conversation
model. This adapter uses no realtime model, background audio, third-party
language service or device voice. Live speech remains off. Enabling it needs
a verified standalone LiveKit speech input and voice output configuration,
a zero-spend limit including transport, and an authenticated participant
connection. Free-form conversation describes the interaction style. It says
nothing about the price of speech or room usage.
