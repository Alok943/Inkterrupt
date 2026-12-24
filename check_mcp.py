"""Read-only MCP handshake and discovery. No inference requests."""
import asyncio
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client
from mcp.client.streamable_http import streamable_http_client

async def check(name, transport):
    async with transport as streams:
        async with ClientSession(*streams[:2]) as client:
            await client.initialize()
            tools = (await client.list_tools()).tools
            assert tools
            print(name, len(tools), [t.name for t in tools[:4]], flush=True)

async def main():
    results = await asyncio.gather(
        check("API", stdio_client(StdioServerParameters(command="uvx", args=["sarvam-mcp"]))),
        check("Docs", streamable_http_client("https://docs.sarvam.ai/_mcp/server")),
        return_exceptions=True)
    for result in results:
        if isinstance(result, Exception):
            raise result

asyncio.run(asyncio.wait_for(main(), 90))
