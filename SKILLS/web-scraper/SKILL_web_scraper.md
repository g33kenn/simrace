---
name: web-scraper
description: "Use this skill whenever you need to scrape web pages, extract information from URLs, download or extract structured content from a website, crawl multiple URLs, or gather data from online sources. Make sure to use this skill whenever the user mentions scraping, crawling, fetching page content, extracting text/tables from a URL, or gathering web information, even if they don't explicitly say 'scrape'."
---

# Web Scraper Skill

This skill provides instructions and tools to retrieve, clean, and extract information from web pages.

## Workflow

1. **Identify Target URLs**: Determine which URLs need to be scraped based on the user request.
2. **Execute Scraper**: Run the bundled python script to fetch and clean the raw HTML, stripping non-content headers/footers/navbars and outputting clean readable text.
   - Run the script: `python scripts/scrape.py <URL> [output_file]`
   - Paths are relative to the skill directory or workspace root depending on where it's executed.
3. **Parse and Extract**:
   - Read the scraped output.
   - Clean, filter, or extract specific data points/tables.
4. **Compile Deliverables**: Present the extracted data in clear Markdown tables, bulleted lists, or CSV format as requested by the user.

## Custom Script Usage

If you need to scrape multiple pages, run a batch scraping job, or extract highly specific patterns, write a script in the `execution/` folder referencing the functions in `SKILLS/web-scraper/scripts/scrape.py`.
