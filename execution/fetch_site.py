import urllib.request
import os

url = "https://simrace.pixelvin.com/"
output_path = os.path.join(".tmp", "original_site.html")

os.makedirs(".tmp", exist_ok=True)

print(f"Fetching {url}...")
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
with urllib.request.urlopen(req) as response:
    content = response.read().decode('utf-8')

with open(output_path, "w", encoding="utf-8") as f:
    f.write(content)

print(f"Saved to {output_path} ({len(content)} bytes)")
