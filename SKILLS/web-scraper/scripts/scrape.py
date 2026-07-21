import sys
import os
import urllib.request
from urllib.parse import urlparse
import re

try:
    from bs4 import BeautifulSoup
except ImportError:
    BeautifulSoup = None

def clean_html(html_content):
    if not BeautifulSoup:
        # Simple fallback regex cleaning if bs4 is missing
        text = re.sub(r'<script.*?</script>', '', html_content, flags=re.DOTALL | re.IGNORECASE)
        text = re.sub(r'<style.*?</style>', '', text, flags=re.DOTALL | re.IGNORECASE)
        text = re.sub(r'<[^>]+>', ' ', text)
        text = re.sub(r'\s+', ' ', text).strip()
        return text

    soup = BeautifulSoup(html_content, 'html.parser')
    
    # Remove script, style, nav, footer, header, head, aside elements
    for element in soup(["script", "style", "nav", "footer", "header", "head", "aside", "noscript", "iframe"]):
        element.decompose()
        
    # Extract text and format clean structure
    # Get text
    text = soup.get_text(separator='\n')
    
    # Clean up excess whitespace/blank lines
    lines = (line.strip() for line in text.splitlines())
    chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
    text = '\n'.join(chunk for chunk in chunks if chunk)
    return text

def scrape_url(url, output_file=None):
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
    }
    
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            html = response.read().decode('utf-8', errors='ignore')
            content = clean_html(html)
            
            if output_file:
                with open(output_file, 'w', encoding='utf-8') as f:
                    f.write(content)
                print(f"Successfully scraped {url} and saved to {output_file}")
            else:
                print(content[:2000])
                if len(content) > 2000:
                    print("\n...[Content Truncated]...")
            return True
    except Exception as e:
        print(f"Error scraping {url}: {e}", file=sys.stderr)
        return False

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print("Usage: python scrape.py <URL> [output_file]")
        sys.exit(1)
        
    target_url = sys.argv[1]
    out_file = sys.argv[2] if len(sys.argv) > 2 else None
    
    success = scrape_url(target_url, out_file)
    sys.exit(0 if success else 1)
