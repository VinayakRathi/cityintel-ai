# Municipal Work Assignment Engine

## Overview

The AI Municipal Work Assignment Engine automatically analyzes citizen complaints and makes intelligent decisions about:

1. **Priority Level** (HIGH, MEDIUM, LOW)
2. **SLA Deadline** (in hours)
3. **Required Resources** (Barricades, Machinery, Raw Materials)

This system acts like an experienced municipal control room officer, making real-world decisions based on severity, public safety, and impact.

## Decision Criteria

The engine evaluates complaints based on:

- Severity of the issue
- Risk to public safety
- Number of citizens affected
- Impact on essential services (water, sewage, roads, electricity)
- Health hazards (overflow, contamination, smell, mosquitoes)
- Whether the issue blocks movement or may cause accidents
- Urgency of repair required

## Priority Rules

### HIGH Priority
Assigned when issues involve:
- Sewage overflow
- Water pipeline burst / no water supply
- Dangerous potholes / road collapse
- Electrical hazards
- Issues affecting many households
- Public health or safety risks

**SLA Range:** 2 to 6 hours

### MEDIUM Priority
Assigned for:
- Localized issues affecting few houses
- Minor drainage blockage
- Streetlight not working
- Garbage collection delays
- Maintenance work needed soon but not dangerous

**SLA Range:** 12 to 24 hours

### LOW Priority
Assigned for:
- Cosmetic repairs
- Non-urgent maintenance
- Small isolated complaints with no risk

**SLA Range:** 48 to 72 hours

## Resource Selection

The engine automatically selects required resources:

- **Barricades** → Area must be secured / traffic risk / open hazard
- **Machinery** → Repair, digging, lifting, cleaning, or technical work needed
- **Raw Materials** → Replacement items like pipes, cement, covers, parts required

Multiple resources can be assigned based on the nature of the complaint.

## API Endpoint

### POST `/assign-work`

**Request Body:**
```json
{
  "complaint_type": "Water Supply",
  "location": "Main Street, Ward 5",
  "description": "Major water pipeline burst causing flooding",
  "impact": "Affecting 100+ households",
  "image_summary": "Large water leak visible with road flooding"
}
```

**Response:**
```json
{
  "priority": "HIGH",
  "sla_hours": 2,
  "resources": ["Barricades", "Machinery", "Raw Materials"],
  "reason": "Critical infrastructure failure requiring immediate response"
}
```

## Testing

Run the test suite to verify the engine:

```bash
cd ai-service
python test_assignment.py
```

The test suite includes 9 scenarios covering:
- 4 HIGH priority cases (sewage overflow, water burst, dangerous pothole, electrical hazard)
- 3 MEDIUM priority cases (streetlight, garbage, drainage)
- 2 LOW priority cases (cosmetic repairs, paint work)

## Integration with Backend

The backend integrates with this engine through:

**Backend Service:** `backend/services/aiService.js`
```javascript
const assignment = await assignWork({
  complaintType: 'Water Supply',
  location: 'Main Street',
  description: 'Pipeline burst',
  impact: 'Multiple households affected',
  imageSummary: 'Water flooding visible'
});
```

**Backend Route:** `backend/routes/ai.js`
```
POST /api/ai/assign-work
```

## Algorithm Details

The engine uses keyword-based analysis with weighted scoring:

1. **Keyword Matching:** Scans complaint text for severity indicators
2. **Score Calculation:** Counts matches for HIGH, MEDIUM, and LOW priority keywords
3. **Priority Determination:** Assigns priority based on highest score
4. **SLA Calculation:** Sets deadline within priority range based on specific keywords
5. **Resource Selection:** Determines required resources based on issue type
6. **Reason Generation:** Provides justification for the decision

### High Priority Keywords
- sewage overflow, water burst, pipeline burst, road collapse
- electrical hazard, exposed wire, health hazard, contamination
- blocking road, accident risk, many households, entire area

### Medium Priority Keywords
- minor leak, slow drainage, streetlight not working
- garbage not collected, small pothole, maintenance needed
- few houses, localized issue

### Low Priority Keywords
- cosmetic, paint, beautification, non-urgent
- minor issue, isolated, single complaint

## Example Scenarios

### Scenario 1: Sewage Overflow (HIGH)
```
Input: "Sewage overflow on main road affecting 50+ families"
Output: Priority=HIGH, SLA=2 hours, Resources=[Barricades, Machinery, Raw Materials]
Reason: "Critical infrastructure failure requiring immediate response"
```

### Scenario 2: Streetlight Issue (MEDIUM)
```
Input: "Streetlight not working for past week"
Output: Priority=MEDIUM, SLA=12 hours, Resources=[Machinery]
Reason: "Localized issue affecting safety during night hours"
```

### Scenario 3: Paint Work (LOW)
```
Input: "Paint peeling off community center wall"
Output: Priority=LOW, SLA=60 hours, Resources=[Raw Materials]
Reason: "Non-urgent maintenance work with no immediate risk"
```

## Future Enhancements

Potential improvements:
1. Machine learning model training on historical complaint data
2. Image analysis integration for automatic severity detection
3. Location-based priority adjustment (hospitals, schools nearby)
4. Time-based adjustments (monsoon season, festivals)
5. Workload balancing across departments
6. Predictive maintenance suggestions

## Deployment

1. Ensure Python dependencies are installed:
   ```bash
   cd ai-service
   pip install -r requirements.txt
   ```

2. Start the AI service:
   ```bash
   python main.py
   ```

3. Service runs on `http://localhost:8001`

4. Backend automatically connects via `AI_SERVICE_URL` environment variable

## Monitoring

The engine provides:
- Health check endpoint: `GET /health`
- Detailed reasoning for each decision
- Confidence indicators through keyword matching
- Fallback mechanisms if AI service is unavailable
