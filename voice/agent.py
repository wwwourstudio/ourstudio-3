"""Local LiveKit model adapter. No cloud room, microphone or speech service."""
import asyncio
import json
import os
from pathlib import Path
from uuid import uuid4

from livekit.agents import Agent, AgentSession, llm
from livekit.agents.types import DEFAULT_API_CONNECT_OPTIONS

ROOT = Path(__file__).resolve().parents[1]


async def plan(turns: list[str]) -> str:
    blocked = "Planning is unavailable. No changes were made."
    payload = json.dumps(turns, ensure_ascii=False).encode()
    if len(turns) > 24 or len(payload) > 32768:
        return "Please start a new planning session."
    try:
        proc = await asyncio.create_subprocess_exec(
            "node", "voice/plan.mjs", cwd=ROOT,
            env={"PATH": os.environ["PATH"],
                 "OURSTUDIO_AXIOM_PLAN_ONLY": os.getenv("OURSTUDIO_AXIOM_PLAN_ONLY", "1")},
            stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.DEVNULL,
        )
        try:
            out, _ = await asyncio.wait_for(proc.communicate(payload), 5)
        finally:
            if proc.returncode is None:
                proc.kill()
                await proc.wait()
        return out.decode() if proc.returncode == 0 and out else blocked
    except (TimeoutError, OSError):
        return blocked


class DojoStream(llm.LLMStream):
    async def _run(self):
        turns = [m.text_content for m in self.chat_ctx.items
                 if isinstance(m, llm.ChatMessage) and m.role == "user" and m.text_content]
        reply = await plan(turns)
        self._event_ch.send_nowait(llm.ChatChunk(
            id=uuid4().hex, delta=llm.ChoiceDelta(role="assistant", content=reply)
        ))


class AxiomDojo(llm.LLM):
    @property
    def model(self):
        return "website-orchestration-v1"

    @property
    def provider(self):
        return "Axiom"

    def chat(self, *, chat_ctx, tools=None, conn_options=DEFAULT_API_CONNECT_OPTIONS, **kwargs):
        if tools:
            raise ValueError("This planner cannot execute agent tools.")
        return DojoStream(self, chat_ctx=chat_ctx, tools=[], conn_options=conn_options)


async def main():
    # No automatic cloud fallback. This exercises the SDK without API keys.
    async with AgentSession(llm=AxiomDojo()) as session:
        await session.start(agent=Agent(instructions="Plan a website with Dojo."), record=False)
        print("Dojo · local planning only. Type /quit to exit.")
        while True:
            try:
                text = await asyncio.to_thread(input, "> ")
            except EOFError:
                return
            if text.strip() == "/quit":
                return
            result = await session.run(user_input=text)
            for event in result.events:
                if event.type == "message" and event.item.role == "assistant":
                    print(event.item.text_content)


if __name__ == "__main__":
    asyncio.run(main())
