from __future__ import annotations
import math, os
from datetime import datetime, timezone
from typing import Optional
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
app=FastAPI(title='aGreen Intelligence',version='1.0.0',docs_url='/docs' if os.getenv('ENABLE_API_DOCS','false').lower()=='true' else None)
origins=[x.strip() for x in os.getenv('ALLOWED_ORIGINS','').split(',') if x.strip()]
if origins:app.add_middleware(CORSMiddleware,allow_origins=origins,allow_methods=['GET','POST'],allow_headers=['Content-Type','X-API-Key'])
def authorize(key:Optional[str]):
    expected=os.getenv('INTELLIGENCE_API_KEY','')
    if expected and key!=expected:raise HTTPException(401,'Invalid API key')
def clamp(v:float,lo=0.0,hi=1.0):return max(lo,min(hi,v))
BASE={'tomato':72,'tomatoes':72,'mango':96,'mangoes':96,'pepper':120,'pineapple':120,'plantain':144,'fish':24,'leafy_vegetables':36}
class RescueInput(BaseModel):
    category:str=Field(min_length=2,max_length=80);hours_since_harvest:float=Field(default=0,ge=0);ambient_storage:bool=True;weather_risk:float=Field(default=.4,ge=0,le=1);buyer_distance_km:float=Field(default=25,ge=0);condition_score:float=Field(default=.8,ge=0,le=1)
class MatchInput(BaseModel):
    distance_km:float=Field(ge=0);quantity_fit:float=Field(ge=0,le=1);price_fit:float=Field(ge=0,le=1);buyer_reliability:float=Field(ge=0,le=1);pickup_capacity:float=Field(ge=0,le=1);urgency:float=Field(ge=0,le=1)
@app.get('/health')
def health():return{'status':'ok','service':'cirquvo-intelligence','version':'1.0.0','time':datetime.now(timezone.utc).isoformat()}
@app.post('/rescue-window')
def rescue(d:RescueInput,x_api_key:Optional[str]=Header(None)):
    authorize(x_api_key);key=d.category.lower().strip().replace(' ','_');base=BASE.get(key,96);storage=1.08 if not d.ambient_storage else .82;weather=1-(d.weather_risk*.25);condition=.65+(d.condition_score*.45);effective=base*storage*weather*condition;remaining=max(0,effective-d.hours_since_harvest);urgency=clamp(1-remaining/max(effective,1));band='critical' if remaining<=12 else 'urgent' if remaining<=30 else 'watch' if remaining<=60 else 'stable';return{'estimated_hours_remaining':round(remaining,1),'urgency_score':round(urgency,3),'urgency_band':band,'model':'rules-rescue-v1'}
@app.post('/match-score')
def match(d:MatchInput,x_api_key:Optional[str]=Header(None)):
    authorize(x_api_key);distance=math.exp(-d.distance_km/160);score=.24*d.quantity_fit+.18*d.price_fit+.22*d.buyer_reliability+.15*d.pickup_capacity+.12*distance+.09*d.urgency;return{'score':round(clamp(score)*100,1),'components':{'distance':round(distance,3),'quantity_fit':d.quantity_fit,'price_fit':d.price_fit,'buyer_reliability':d.buyer_reliability,'pickup_capacity':d.pickup_capacity,'urgency':d.urgency},'model':'rules-match-v1'}
