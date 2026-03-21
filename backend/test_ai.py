import asyncio
from app.services.ai_service import _get_client, CLAUDE_ANALYSIS_MODEL
from app.config import get_settings
async def main():
    try:
        settings = get_settings()
        client = _get_client()
        response = client.messages.create(
            model=CLAUDE_ANALYSIS_MODEL,
            max_tokens=100,
            messages=[{"role": "user", "content": "Hello"}]
        )
        print("Success:", response.content[0].text)
    except Exception as e:
        print("Error:", repr(e))
asyncio.run(main())
