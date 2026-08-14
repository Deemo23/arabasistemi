import { headers } from "next/headers";

/**
 * İstemci IP.
 * TRUST_PROXY=true/1 değilse X-Forwarded-For / X-Real-Ip yok sayılır
 * (istemci spoof edemesin). Reverse proxy arkasında TRUST_PROXY açın;
 * proxy X-Real-Ip'yi kendisi yazmalı / istemci XFF'ini ezmeli.
 */
export async function istemciIp(): Promise<string> {
  const trustProxy =
    process.env.TRUST_PROXY === "1" ||
    process.env.TRUST_PROXY === "true";

  if (!trustProxy) {
    return "direct";
  }

  const h = await headers();
  const realIp = h.get("x-real-ip")?.trim();
  if (realIp && gecerliIpMi(realIp)) {
    return realIp;
  }

  const forwarded = h.get("x-forwarded-for");
  if (forwarded) {
    // Proxy eklemişse zincirde en sağdaki hop genelde en yakın güvenilir nokta
    const parts = forwarded
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    const son = parts[parts.length - 1];
    if (son && gecerliIpMi(son)) return son;
  }

  return "direct";
}

function gecerliIpMi(ip: string) {
  if (ip.length > 45 || /[\s/?#]/.test(ip)) return false;
  // Basit IPv4
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) return true;
  // Basit IPv6 (sıkıştırılmış dahil)
  if (/^[0-9a-f:]+$/i.test(ip) && ip.includes(":")) return true;
  return false;
}
