#!/usr/bin/env python3
"""
Test script for Municipal Work Assignment Engine
"""
import requests
import json

# Test cases covering different scenarios
test_cases = [
    {
        "name": "HIGH Priority - Sewage Overflow",
        "data": {
            "complaint_type": "Sewage",
            "location": "Main Street, Ward 5",
            "description": "Sewage overflow on the main road causing severe health hazard. Multiple households affected with foul smell and waterlogging.",
            "impact": "Affecting 50+ families, blocking road access",
            "image_summary": "Image shows sewage water flooding the street"
        }
    },
    {
        "name": "HIGH Priority - Water Pipeline Burst",
        "data": {
            "complaint_type": "Water Supply",
            "location": "Colony Road, Ward 3",
            "description": "Major water pipeline burst causing flooding and complete water supply disruption to entire colony",
            "impact": "No water supply to 100+ households",
            "image_summary": "Large water leak visible with road flooding"
        }
    },
    {
        "name": "HIGH Priority - Dangerous Pothole",
        "data": {
            "complaint_type": "Road",
            "location": "Highway Junction",
            "description": "Deep pothole on highway causing accident risk. Road collapse visible with exposed underground pipes.",
            "impact": "Major traffic disruption, accident risk to vehicles",
            "image_summary": "Deep cavity in road surface blocking traffic"
        }
    },
    {
        "name": "HIGH Priority - Electrical Hazard",
        "data": {
            "complaint_type": "Electricity",
            "location": "Market Area, Ward 7",
            "description": "Exposed electrical wires hanging low near pedestrian area. Risk of electric shock.",
            "impact": "Safety hazard to public, children playing nearby",
            "image_summary": "Live wires hanging at dangerous height"
        }
    },
    {
        "name": "MEDIUM Priority - Streetlight Not Working",
        "data": {
            "complaint_type": "Streetlight",
            "location": "Park Street",
            "description": "Streetlight not working for past week. Area becomes dark at night.",
            "impact": "Safety concern during night hours for few residents",
            "image_summary": "Non-functional streetlight pole"
        }
    },
    {
        "name": "MEDIUM Priority - Garbage Collection Delay",
        "data": {
            "complaint_type": "Sanitation",
            "location": "Residential Colony",
            "description": "Garbage not collected for 3 days. Waste accumulation near residential area.",
            "impact": "Affecting 10-15 households, smell issue",
            "image_summary": "Garbage pile near residential building"
        }
    },
    {
        "name": "MEDIUM Priority - Minor Drainage Blockage",
        "data": {
            "complaint_type": "Drainage",
            "location": "Side Lane, Ward 2",
            "description": "Drainage blockage causing slow water flow. Minor waterlogging during rain.",
            "impact": "Localized issue affecting few houses",
            "image_summary": "Partially blocked drain with standing water"
        }
    },
    {
        "name": "LOW Priority - Cosmetic Road Repair",
        "data": {
            "complaint_type": "Road",
            "location": "Park Road",
            "description": "Small crack in road surface. Cosmetic repair needed for beautification.",
            "impact": "No immediate risk, isolated complaint",
            "image_summary": "Minor surface crack visible"
        }
    },
    {
        "name": "LOW Priority - Paint Work Request",
        "data": {
            "complaint_type": "Maintenance",
            "location": "Community Center",
            "description": "Paint peeling off community center wall. Non-urgent beautification work needed.",
            "impact": "Cosmetic issue only",
            "image_summary": "Faded paint on building wall"
        }
    }
]

def test_assignment_engine(base_url="http://localhost:8001"):
    """Test the work assignment engine with various scenarios"""
    
    print("=" * 80)
    print("MUNICIPAL WORK ASSIGNMENT ENGINE - TEST SUITE")
    print("=" * 80)
    print()
    
    # Check health first
    try:
        health_response = requests.get(f"{base_url}/health", timeout=5)
        if health_response.status_code == 200:
            print("✓ AI Service is running")
            print()
        else:
            print("✗ AI Service health check failed")
            return
    except requests.exceptions.RequestException as e:
        print(f"✗ Cannot connect to AI Service at {base_url}")
        print(f"  Error: {e}")
        print("\n  Please ensure the AI service is running:")
        print("  cd ai-service && python main.py")
        return
    
    # Run test cases
    results = []
    for i, test_case in enumerate(test_cases, 1):
        print(f"Test {i}/{len(test_cases)}: {test_case['name']}")
        print("-" * 80)
        
        try:
            response = requests.post(
                f"{base_url}/assign-work",
                json=test_case['data'],
                timeout=10
            )
            
            if response.status_code == 200:
                result = response.json()
                results.append({
                    "test": test_case['name'],
                    "success": True,
                    "result": result
                })
                
                print(f"  Complaint: {test_case['data']['complaint_type']}")
                print(f"  Location: {test_case['data']['location']}")
                print(f"  Description: {test_case['data']['description'][:60]}...")
                print()
                print(f"  ✓ PRIORITY: {result['priority']}")
                print(f"  ✓ SLA: {result['sla_hours']} hours")
                print(f"  ✓ RESOURCES: {', '.join(result['resources'])}")
                print(f"  ✓ REASON: {result['reason']}")
                print()
            else:
                print(f"  ✗ Request failed with status {response.status_code}")
                print(f"  Response: {response.text}")
                results.append({
                    "test": test_case['name'],
                    "success": False,
                    "error": response.text
                })
                print()
                
        except requests.exceptions.RequestException as e:
            print(f"  ✗ Request error: {e}")
            results.append({
                "test": test_case['name'],
                "success": False,
                "error": str(e)
            })
            print()
    
    # Summary
    print("=" * 80)
    print("TEST SUMMARY")
    print("=" * 80)
    
    successful = sum(1 for r in results if r['success'])
    total = len(results)
    
    print(f"\nTotal Tests: {total}")
    print(f"Passed: {successful}")
    print(f"Failed: {total - successful}")
    
    # Priority distribution
    if successful > 0:
        print("\nPriority Distribution:")
        priorities = {}
        for r in results:
            if r['success']:
                priority = r['result']['priority']
                priorities[priority] = priorities.get(priority, 0) + 1
        
        for priority, count in sorted(priorities.items()):
            print(f"  {priority}: {count} cases")
    
    print()

if __name__ == "__main__":
    test_assignment_engine()
