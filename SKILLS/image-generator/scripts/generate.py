import os
import sys
import argparse

# Try to find and load .env file from common locations (workspace root)
def load_dotenv():
    search_paths = ['.env', '../.env', '../../.env', '../../../.env']
    for path in search_paths:
        if os.path.exists(path):
            with open(path, 'r', encoding='utf-8') as f:
                for line in f:
                    line = line.strip()
                    if line and not line.startswith('#') and '=' in line:
                        k, v = line.split('=', 1)
                        # Remove quotes if present
                        v = v.strip().strip("'").strip('"')
                        os.environ[k.strip()] = v
            break

load_dotenv()

try:
    from google import genai
    from google.genai import types
except ImportError:
    print("Error: 'google-genai' library is not installed. Please run: pip install google-genai", file=sys.stderr)
    sys.exit(1)

def generate_image(prompt, output_path, model_name):
    # Ensure GEMINI_API_KEY is available
    if not os.environ.get("GEMINI_API_KEY"):
        # Let's check if API_KEY is set under another name
        if os.environ.get("GOOGLE_API_KEY"):
            os.environ["GEMINI_API_KEY"] = os.environ["GOOGLE_API_KEY"]
        else:
            print("Warning: GEMINI_API_KEY environment variable is not set. The client will attempt to use default credentials.", file=sys.stderr)
            
    client = genai.Client()
    
    print(f"Generating image using model '{model_name}'...")
    print(f"Prompt: {prompt}")
    
    try:
        # Check if the model supports generate_content (like gemini-2.5-flash-image)
        if 'gemini' in model_name:
            response = client.models.generate_content(
                model=model_name,
                contents=prompt
            )
            
            # Extract image bytes from response parts
            image_data = None
            for part in response.candidates[0].content.parts:
                if part.inline_data:
                    image_data = part.inline_data.data
                    mime_type = part.inline_data.mime_type
                    break
            
            if image_data:
                with open(output_path, 'wb') as f:
                    f.write(image_data)
                print(f"Successfully generated image and saved to {output_path}")
                return True
            else:
                print("Error: No image data returned in the response parts.", file=sys.stderr)
                # Print debug info of response
                print(response, file=sys.stderr)
                return False
        else:
            # Fallback for dedicated Imagen models (e.g. imagen-3.0-generate-002) using generate_images
            response = client.models.generate_images(
                model=model_name,
                prompt=prompt,
                config=types.GenerateImagesConfig(
                    number_of_images=1,
                    output_mime_type="image/png"
                )
            )
            
            if response.generated_images:
                # Access image bytes
                generated_image = response.generated_images[0]
                image_bytes = generated_image.image.image_bytes
                with open(output_path, 'wb') as f:
                    f.write(image_bytes)
                print(f"Successfully generated image and saved to {output_path}")
                return True
            else:
                print("Error: No image was generated.", file=sys.stderr)
                return False
                
    except Exception as e:
        print(f"Error during image generation: {e}", file=sys.stderr)
        return False

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description="Generate an image using Google GenAI (Nano Banana).")
    parser.add_argument("--prompt", required=True, help="The prompt to generate an image for.")
    parser.add_argument("--output", required=True, help="The file path to save the generated image.")
    parser.add_argument("--model", default="gemini-2.5-flash-image", help="The model name to use (default: gemini-2.5-flash-image).")
    
    args = parser.parse_args()
    
    success = generate_image(args.prompt, args.output, args.model)
    sys.exit(0 if success else 1)
