import requests
import sys
import json
from datetime import datetime

class CodeDebuggerAPITester:
    def __init__(self, base_url="https://ai-code-fixer-2.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0

    def run_test(self, name, method, endpoint, expected_status, data=None, timeout=30):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=timeout)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=timeout)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                return True, response.json() if response.text else {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                if response.text:
                    print(f"   Response: {response.text[:200]}...")
                return False, {}

        except requests.exceptions.Timeout:
            print(f"❌ Failed - Request timed out after {timeout} seconds")
            return False, {}
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_debug_code(self):
        """Test code debugging functionality"""
        buggy_python_code = """def add(a, b):
    return a + c  # Bug: 'c' is not defined
"""
        
        success, response = self.run_test(
            "Debug Python Code",
            "POST",
            "debug",
            200,
            data={
                "code": buggy_python_code,
                "language": "python"
            },
            timeout=60  # AI calls can take longer
        )
        
        if success:
            # Verify all required fields are present
            required_fields = ['explanation', 'errors', 'how_to_fix', 'fixed_code', 'id', 'session_id']
            missing_fields = [field for field in required_fields if field not in response]
            
            if missing_fields:
                print(f"⚠️  Warning: Missing fields in response: {missing_fields}")
                return False, None
            
            # Check if AI found the error
            if 'c' in response['errors'].lower() or 'undefined' in response['errors'].lower():
                print(f"✅ AI correctly identified the error")
            else:
                print(f"⚠️  AI may not have identified the main error: {response['errors'][:100]}...")
            
            return True, response['id']
        
        return False, None

    def test_get_history(self):
        """Test getting debugging history"""
        success, response = self.run_test(
            "Get Debug History",
            "GET",
            "history",
            200
        )
        
        if success:
            print(f"✅ Retrieved {len(response)} history items")
            return True, response
        
        return False, []

    def test_get_debug_detail(self, debug_id):
        """Test getting specific debug session details"""
        if not debug_id:
            print("⚠️  Skipping debug detail test - no valid debug_id")
            return False
            
        success, response = self.run_test(
            "Get Debug Detail",
            "GET",
            f"history/{debug_id}",
            200
        )
        
        if success:
            print(f"✅ Retrieved debug details for session {debug_id}")
            return True
        
        return False

    def test_debug_different_languages(self):
        """Test debugging different programming languages"""
        test_cases = [
            {
                "language": "javascript",
                "code": "function add(a, b) {\n    return a + c;\n}"
            },
            {
                "language": "java", 
                "code": "public class Test {\n    public int add(int a, int b) {\n        return a + c;\n    }\n}"
            }
        ]
        
        passed = 0
        for test_case in test_cases:
            success, _ = self.run_test(
                f"Debug {test_case['language'].upper()} Code",
                "POST", 
                "debug",
                200,
                data=test_case,
                timeout=60
            )
            if success:
                passed += 1
        
        print(f"✅ Language testing: {passed}/{len(test_cases)} passed")
        return passed == len(test_cases)

def main():
    print("🚀 Starting Code Debugger API Tests")
    print("=" * 50)
    
    tester = CodeDebuggerAPITester()
    debug_id = None
    
    # Test 1: Debug Python code
    success, debug_id = tester.test_debug_code()
    if not success:
        print("❌ Critical: Code debugging failed - this is core functionality")
    
    # Test 2: Get history
    success, history = tester.test_get_history()
    
    # Test 3: Get specific debug detail (if we have a debug_id)
    if debug_id:
        tester.test_get_debug_detail(debug_id)
    
    # Test 4: Test different programming languages
    tester.test_debug_different_languages()
    
    # Print final results
    print(f"\n📊 Final Results:")
    print(f"Tests run: {tester.tests_run}")
    print(f"Tests passed: {tester.tests_passed}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print("❌ Some tests failed - check the details above")
        return 1

if __name__ == "__main__":
    sys.exit(main())