
import asyncio
import json
import os
from io import BytesIO
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from google import genai
from google.genai import types


# ==========================================
# 1. LOAD ENVIRONMENT VARIABLES
# ==========================================

env_path = Path(__file__).with_name(".env")
load_dotenv(dotenv_path=env_path)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if not GEMINI_API_KEY:
    raise RuntimeError(
        "GEMINI_API_KEY is missing. Check backend/.env"
    )

client = genai.Client(api_key=GEMINI_API_KEY)

print("Gemini Client Initialized Successfully!")


# ==========================================
# 2. GEMINI RETRY FUNCTION
# ==========================================

async def generate_with_retry(contents, config, max_attempts=4):

    for attempt in range(max_attempts):
        try:
            response = await client.aio.models.generate_content(
               model="gemini-3.1-flash-lite",
                contents=contents,
                config=config
            )

            return response

        except Exception as error:

            # Print the actual Gemini error
            print(f"\nGEMINI ERROR DETAILS: {repr(error)}\n")

            error_message = str(error).upper()

            temporary_errors = [
             "503",
             "UNAVAILABLE",
             "500",
             "INTERNAL",
             "504",
             "DEADLINE_EXCEEDED"
        ]

            is_temporary = any(
                message in error_message
                for message in temporary_errors
            )

            if not is_temporary:
                raise

            if attempt == max_attempts - 1:
                raise

            wait_time = 5 * (attempt + 1)

            print(
                f"Gemini temporarily unavailable. "
                f"Retrying in {wait_time} seconds... "
                f"Attempt {attempt + 1}/{max_attempts}"
            )

            await asyncio.sleep(wait_time)


# ==========================================
# 3. INITIALIZE FASTAPI
# ==========================================

app = FastAPI(title="SnapStory AI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# 4. HOME ROUTE
# ==========================================

@app.get("/")
def home():
    return {
        "message": "Welcome to SnapStory AI Backend!",
        "status": "running"
    }


# ==========================================
# 5. HEALTH CHECK
# ==========================================

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "application": "SnapStory AI"
    }


# ==========================================
# 6. ANALYZE PHOTOS AND GENERATE CAROUSEL
# ==========================================

@app.post("/api/analyze-photos")
async def analyze_photos(
    files: list[UploadFile] = File(...),
    prompt: str = Form(...)
):

    if not files:
        raise HTTPException(
            status_code=400,
            detail="Please upload at least one photo."
        )

    if len(files) > 20:
        raise HTTPException(
            status_code=400,
            detail="Maximum 20 photos allowed."
        )

    try:

        # ======================================
        # STEP 1: PREPARE PHOTOS FOR GEMINI
        # ======================================

        contents = [
            f"""
            You are the photo analysis assistant for SnapStory AI.

            User's request:
            {prompt}

            Analyze ALL uploaded photos together.

            For every photo:
            - Identify visible objects and activities.
            - Describe the environment.
            - Identify mood, colors and visual style.
            - Suggest a suitable role in the carousel.
            - Identify photos that appear visually similar.

            Then:
            - Group photos by common themes.
            - Recommend the strongest photos.
            - Suggest a storytelling order.
            - Explain which photos may be repetitive.

            Return valid JSON with this structure:

            {{
                "overall_theme": "string",
                "photo_analysis": [
                    {{
                        "photo_number": 1,
                        "description": "string",
                        "mood": "string",
                        "visual_style": "string",
                        "theme": "string",
                        "carousel_role": "string"
                    }}
                ],
                "photo_groups": [
                    {{
                        "group_name": "string",
                        "photo_numbers": [1, 2],
                        "reason": "string"
                    }}
                ],
                "recommended_order": [1, 2],
                "repetitive_photos": [],
                "selected_photos": [1, 2],
                "storytelling_idea": "string"
            }}

            Only use photo numbers from uploaded images.
            Do not invent visual details.
            Return JSON only.
            """
        ]

        photo_count = 0

        for file in files:

            image_data = await file.read()

            # Validate image
            image = Image.open(BytesIO(image_data))
            image_format = image.format
            image.verify()

            mime_types = {
                "JPEG": "image/jpeg",
                "PNG": "image/png",
                "WEBP": "image/webp"
            }

            mime_type = mime_types.get(image_format)

            if not mime_type:
                raise HTTPException(
                    status_code=400,
                    detail=f"Unsupported image format: {file.filename}"
                )

            photo_count += 1

            contents.append(
                f"Photo {photo_count}: {file.filename}"
            )

            contents.append(
                types.Part.from_bytes(
                    data=image_data,
                    mime_type=mime_type
                )
            )

        # ======================================
        # STEP 2: ANALYZE ALL PHOTOS
        # ======================================

        print(f"Analyzing {photo_count} uploaded photos...")

        response = await generate_with_retry(
            contents=contents,
            config=types.GenerateContentConfig(
                response_mime_type="application/json"
            )
        )

        photo_analysis = json.loads(response.text)

        print("Photo analysis completed successfully!")

        # ======================================
        # STEP 3: GENERATE CAROUSEL CONTENT
        # ======================================

        content_prompt = f"""
        You are an expert Instagram carousel content creator
        working for SnapStory AI.

        USER'S ORIGINAL PROMPT:
        {prompt}

        PHOTO ANALYSIS:
        {json.dumps(photo_analysis, ensure_ascii=False)}

        YOUR TASK:

        Create an engaging Instagram carousel using the
        analyzed and selected photos.

        IMPORTANT RULES:

        1. Follow the user's original prompt and requested style.
        2. Improve storytelling without changing the user's intention.
        3. Use only information supported by the photo analysis.
        4. Do not invent events, locations or experiences.
        5. Keep headings short and engaging.
        6. Make captions natural and easy to understand.
        7. Give the first slide a strong opening hook.
        8. Give the final slide a suitable closing message or CTA.
        9. Keep content consistent across all slides.
        10. Use only photo numbers from selected_photos.
        11. Follow the recommended photo order.
        12. Create one slide for each selected photo.

        RETURN VALID JSON IN THIS FORMAT:

        {{
            "carousel_title": "string",
            "overall_style": "string",
            "hook": "string",
            "slides": [
                {{
                    "photo_number": 1,
                    "heading": "string",
                    "caption": "string",
                    "purpose": "string"
                }}
            ],
            "final_slide_cta": "string",
            "instagram_caption": "string",
            "hashtags": ["#example", "#instagram"]
        }}

        Return JSON only.
        """

        content_response = await generate_with_retry(
            contents=content_prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json"
            )
        )

        carousel_content = json.loads(content_response.text)

        print("Carousel content generated successfully!")

        # ======================================
        # STEP 4: RETURN COMPLETE RESULT
        # ======================================

        return {
            "total_photos": photo_count,
            "user_prompt": prompt,
            "analysis": photo_analysis,
            "carousel_content": carousel_content
        }

    except HTTPException:
        raise

    except Exception as error:

        print("\nAPI ERROR DETAILS:", repr(error))

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )
