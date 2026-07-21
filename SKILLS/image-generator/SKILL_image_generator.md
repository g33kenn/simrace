---
name: image-generator
description: "Use this skill whenever you need to generate images, create graphics, draw illustrations, or edit images using the Nano Banana latest version (such as gemini-2.5-flash-image). Trigger whenever the user mentions generating images, drawing pictures, or using 'nano banana'."
---

# Image Generator Skill

This skill enables generating images from text prompts using Google's latest generative AI image models (also known as Nano Banana).

## Workflow

1. **Formulate Prompt**: Define a clear, descriptive visual prompt for the image.
2. **Determine Model**: Use the latest supported model (default is `gemini-2.5-flash-image`).
3. **Execute Generator**: Run the script to generate and save the image:
   - Run the script: `python scripts/generate.py --prompt "description of image" --output "output_path.png" [--model "model-id"]`
   - Paths are relative to the skill directory or workspace root depending on where it's executed.
4. **Deliver Asset**: Confirm the file is saved and ready for the user's presentation, web app, or document.
