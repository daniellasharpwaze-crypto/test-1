import { NextResponse } from "next/server";
import os from "os";

export async function GET() {
  const interfaces = os.networkInterfaces();
  const candidates: Array<{ name: string; address: string }> = [];

  for (const name of Object.keys(interfaces)) {
    const nets = interfaces[name];
    if (!nets) continue;
    for (const net of nets) {
      if (net.family === "IPv4" && !net.internal) {
        candidates.push({ name, address: net.address });
      }
    }
  }

  // Prefer Wi-Fi / Ethernet 192.168.x.x or 10.x.x.x over virtual adapters
  const preferred =
    candidates.find(
      c =>
        !/vEthernet|VirtualBox|VMware|WSL|Docker|Loopback/i.test(c.name) &&
        (c.address.startsWith("192.168.") || c.address.startsWith("10."))
    ) ||
    candidates.find(c => !/vEthernet|VirtualBox|VMware|WSL|Docker|Loopback/i.test(c.name)) ||
    candidates[0];

  return NextResponse.json({ lanIp: preferred?.address ?? null });
}
