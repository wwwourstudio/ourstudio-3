import os
import unittest
from unittest.mock import patch

from livekit.agents import Agent, AgentSession
from agent import AxiomDojo, plan


class LocalConversation(unittest.IsolatedAsyncioTestCase):
    async def test_catalog_interview_through_livekit(self):
        async with AgentSession(llm=AxiomDojo()) as session:
            await session.start(agent=Agent(instructions="Plan a website with Dojo."), record=False)
            for prompt, expected in [
                ("catalog", "business or practice name"),
                ("Example stationery", "products"),
                ("Paper and ink", "contact"),
                ("Example front desk", "visual brand"),
                ("Warm neutral", "Nothing was built or published"),
                ("Start over", "Which kind"),
            ]:
                result = await session.run(user_input=prompt)
                replies = [e.item.text_content for e in result.events
                           if e.type == "message" and e.item.role == "assistant"]
                self.assertEqual(len(replies), 1)
                self.assertIn(expected, replies[0])

    async def test_unavailable_does_not_fall_back(self):
        with patch.dict(os.environ, {"OURSTUDIO_AXIOM_PLAN_ONLY": "0"}):
            self.assertIn("unavailable", await plan(["doctor website"]))

    async def test_unsupported_and_incomplete_requests(self):
        self.assertIn("Which kind", await plan(["Publish a website and charge my card"]))
        self.assertIn("business or practice name", await plan(["clinic", "skip"]))
        self.assertIn("business or practice name", await plan(["clinic", "Example", "reset", "catalog"]))
        self.assertIn("new planning session", await plan(["test"] * 25))
