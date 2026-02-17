from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

class DebugRequest(BaseModel):
    code: str
    language: str
    session_id: Optional[str] = None

class DebugResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    session_id: str
    code: str
    language: str
    explanation: str
    errors: str
    how_to_fix: str
    fixed_code: str
    timestamp: datetime

class DebugSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    session_id: str
    language: str
    code_snippet: str
    timestamp: datetime

@api_router.post("/debug", response_model=DebugResponse)
async def debug_code(request: DebugRequest):
    try:
        session_id = request.session_id or str(uuid.uuid4())
        
        system_message = """You are an expert code debugger. When given code, you must analyze it and respond in this EXACT format:

## EXPLANATION
[Explain what the code does in simple, basic English]

## ERRORS
[List all errors, bugs, or issues found in the code. If no errors, write "No errors found."]

## HOW TO FIX
[Provide step-by-step instructions in simple English on how to fix the errors]

## FIXED CODE
```
[Provide the complete corrected code here]
```

Always use simple and basic English. Be clear and concise."""
        
        chat = LlmChat(
            api_key=os.environ.get('EMERGENT_LLM_KEY'),
            session_id=session_id,
            system_message=system_message
        ).with_model("openai", "gpt-5.2")
        
        user_message = UserMessage(
            text=f"Debug this {request.language} code:\n\n{request.code}"
        )
        
        response_text = await chat.send_message(user_message)
        
        explanation = ""
        errors = ""
        how_to_fix = ""
        fixed_code = ""
        
        sections = response_text.split("##")
        for section in sections:
            section = section.strip()
            if section.upper().startswith("EXPLANATION"):
                explanation = section.replace("EXPLANATION", "", 1).strip()
            elif section.upper().startswith("ERRORS"):
                errors = section.replace("ERRORS", "", 1).strip()
            elif section.upper().startswith("HOW TO FIX"):
                how_to_fix = section.replace("HOW TO FIX", "", 1).strip()
            elif section.upper().startswith("FIXED CODE"):
                fixed_code = section.replace("FIXED CODE", "", 1).strip()
                if fixed_code.startswith("```"):
                    fixed_code = fixed_code.split("```", 2)[1]
                    if "\n" in fixed_code:
                        lines = fixed_code.split("\n")
                        if lines[0].strip() in ["python", "javascript", "java", "cpp", "c", "csharp", "ruby", "go", "php", "typescript"]:
                            fixed_code = "\n".join(lines[1:])
                fixed_code = fixed_code.strip()
        
        debug_id = str(uuid.uuid4())
        timestamp = datetime.now(timezone.utc)
        
        debug_result = DebugResponse(
            id=debug_id,
            session_id=session_id,
            code=request.code,
            language=request.language,
            explanation=explanation,
            errors=errors,
            how_to_fix=how_to_fix,
            fixed_code=fixed_code,
            timestamp=timestamp
        )
        
        doc = debug_result.model_dump()
        doc['timestamp'] = doc['timestamp'].isoformat()
        await db.debug_history.insert_one(doc)
        
        return debug_result
    
    except Exception as e:
        logging.error(f"Error debugging code: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error debugging code: {str(e)}")

@api_router.get("/history", response_model=List[DebugSession])
async def get_history():
    try:
        history = await db.debug_history.find({}, {"_id": 0}).sort("timestamp", -1).limit(50).to_list(50)
        
        sessions = []
        for item in history:
            if isinstance(item['timestamp'], str):
                item['timestamp'] = datetime.fromisoformat(item['timestamp'])
            
            sessions.append(DebugSession(
                id=item['id'],
                session_id=item['session_id'],
                language=item['language'],
                code_snippet=item['code'][:100] + "..." if len(item['code']) > 100 else item['code'],
                timestamp=item['timestamp']
            ))
        
        return sessions
    
    except Exception as e:
        logging.error(f"Error fetching history: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error fetching history: {str(e)}")

@api_router.get("/history/{debug_id}", response_model=DebugResponse)
async def get_debug_detail(debug_id: str):
    try:
        result = await db.debug_history.find_one({"id": debug_id}, {"_id": 0})
        
        if not result:
            raise HTTPException(status_code=404, detail="Debug session not found")
        
        if isinstance(result['timestamp'], str):
            result['timestamp'] = datetime.fromisoformat(result['timestamp'])
        
        return DebugResponse(**result)
    
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error fetching debug detail: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error fetching debug detail: {str(e)}")

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()