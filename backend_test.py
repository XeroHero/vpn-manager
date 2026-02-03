#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class PiVPNAPITester:
    def __init__(self, base_url="https://pivpn-manager.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}" if endpoint else self.base_url
        if headers is None:
            headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)

            success = response.status_code == expected_status
            
            result = {
                "test_name": name,
                "method": method,
                "endpoint": endpoint,
                "expected_status": expected_status,
                "actual_status": response.status_code,
                "success": success,
                "response_data": None,
                "error": None
            }

            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    result["response_data"] = response.json()
                except:
                    result["response_data"] = response.text
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    result["error"] = response.json()
                except:
                    result["error"] = response.text

            self.test_results.append(result)
            return success, response

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            result = {
                "test_name": name,
                "method": method,
                "endpoint": endpoint,
                "expected_status": expected_status,
                "actual_status": None,
                "success": False,
                "response_data": None,
                "error": str(e)
            }
            self.test_results.append(result)
            return False, None

    def test_health_check(self):
        """Test API health check"""
        return self.run_test("API Health Check", "GET", "", 200)

    def test_create_server(self):
        """Test creating a server configuration"""
        server_data = {
            "name": "Test Server",
            "host": "192.168.1.100",
            "port": 22,
            "username": "testuser",
            "auth_type": "password",
            "password": "testpass"
        }
        success, response = self.run_test("Create Server", "POST", "servers", 200, server_data)
        if success and response:
            try:
                return success, response.json().get('id')
            except:
                return success, None
        return success, None

    def test_list_servers(self):
        """Test listing servers"""
        return self.run_test("List Servers", "GET", "servers", 200)

    def test_get_server(self, server_id):
        """Test getting a specific server"""
        if not server_id:
            print("⚠️  Skipping get server test - no server ID available")
            return False, None
        return self.run_test("Get Server", "GET", f"servers/{server_id}", 200)

    def test_delete_server(self, server_id):
        """Test deleting a server"""
        if not server_id:
            print("⚠️  Skipping delete server test - no server ID available")
            return False, None
        return self.run_test("Delete Server", "DELETE", f"servers/{server_id}", 200)

    def test_server_connection(self, server_id):
        """Test server connection (will likely fail without real server)"""
        if not server_id:
            print("⚠️  Skipping connection test - no server ID available")
            return False, None
        return self.run_test("Test Server Connection", "POST", f"servers/{server_id}/test", 200)

    def test_list_profiles_no_server(self):
        """Test listing profiles with invalid server ID (should fail)"""
        return self.run_test("List Profiles (Invalid Server)", "GET", "pivpn/invalid-id/list", 404)

    def test_get_logs(self):
        """Test getting command logs"""
        return self.run_test("Get Command Logs", "GET", "logs", 200)

    def test_clear_logs(self):
        """Test clearing command logs"""
        return self.run_test("Clear Command Logs", "DELETE", "logs", 200)

    def print_summary(self):
        """Print test summary"""
        print(f"\n{'='*60}")
        print(f"📊 TEST SUMMARY")
        print(f"{'='*60}")
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Tests Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%" if self.tests_run > 0 else "0%")
        
        # Show failed tests
        failed_tests = [t for t in self.test_results if not t['success']]
        if failed_tests:
            print(f"\n❌ FAILED TESTS:")
            for test in failed_tests:
                print(f"   • {test['test_name']}: {test.get('error', 'Status mismatch')}")

def main():
    print("🚀 Starting PiVPN Command Center API Tests")
    print("=" * 60)
    
    tester = PiVPNAPITester()
    server_id = None

    # Test 1: Health Check
    tester.test_health_check()

    # Test 2: Server CRUD Operations
    success, server_id = tester.test_create_server()
    tester.test_list_servers()
    
    if server_id:
        tester.test_get_server(server_id)
        # Test connection (expected to fail without real server)
        tester.test_server_connection(server_id)
        # Clean up - delete the test server
        tester.test_delete_server(server_id)
    
    # Test 3: Profile operations (expected to fail without valid server)
    tester.test_list_profiles_no_server()

    # Test 4: Logs operations
    tester.test_get_logs()
    tester.test_clear_logs()

    # Print results
    tester.print_summary()
    
    # Return appropriate exit code
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())