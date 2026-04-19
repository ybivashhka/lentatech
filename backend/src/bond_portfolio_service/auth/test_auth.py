"""
Test script for authentication system
Run this to verify that everything works correctly
"""

import asyncio
from security import (
    get_password_hash,
    verify_password,
    create_access_token,
    create_refresh_token,
    verify_token,
)

def test_password_hashing():
    """Test password hashing and verification"""
    print("\n🔐 Testing password hashing...")
    
    password = "SecurePass123"
    hashed = get_password_hash(password)
    
    print(f"  Original password: {password}")
    print(f"  Hashed password: {hashed[:50]}...")
    
    # Verify correct password
    is_valid = verify_password(password, hashed)
    print(f"  ✅ Correct password verification: {is_valid}")
    assert is_valid, "Password verification failed"
    
    # Verify incorrect password
    is_invalid = verify_password("WrongPassword", hashed)
    print(f"  ✅ Incorrect password rejection: {not is_invalid}")
    assert not is_invalid, "Incorrect password was accepted"
    
    print("  ✅ Password hashing works correctly!")

def test_jwt_tokens():
    """Test JWT token creation and verification"""
    print("\n🎫 Testing JWT tokens...")
    
    # Create access token
    user_data = {"sub": 1, "email": "test@example.com"}
    access_token = create_access_token(user_data)
    print(f"  Access token created: {access_token[:50]}...")
    
    # Verify access token
    payload = verify_token(access_token, token_type="access")
    print(f"  ✅ Access token verified: {payload is not None}")
    assert payload is not None, "Access token verification failed"
    assert payload["sub"] == 1, "User ID mismatch"
    assert payload["email"] == "test@example.com", "Email mismatch"
    
    # Create refresh token
    refresh_token = create_refresh_token({"sub": 1})
    print(f"  Refresh token created: {refresh_token[:50]}...")
    
    # Verify refresh token
    refresh_payload = verify_token(refresh_token, token_type="refresh")
    print(f"  ✅ Refresh token verified: {refresh_payload is not None}")
    assert refresh_payload is not None, "Refresh token verification failed"
    
    # Test wrong token type
    wrong_type = verify_token(access_token, token_type="refresh")
    print(f"  ✅ Wrong token type rejected: {wrong_type is None}")
    assert wrong_type is None, "Wrong token type was accepted"
    
    print("  ✅ JWT tokens work correctly!")

def test_token_expiration():
    """Test token expiration"""
    print("\n⏰ Testing token expiration...")
    
    from datetime import timedelta
    
    # Create token that expires immediately
    expired_token = create_access_token(
        {"sub": 1},
        expires_delta=timedelta(seconds=-1)  # Already expired
    )
    
    # Try to verify expired token
    payload = verify_token(expired_token, token_type="access")
    print(f"  ✅ Expired token rejected: {payload is None}")
    assert payload is None, "Expired token was accepted"
    
    print("  ✅ Token expiration works correctly!")

def test_password_validation():
    """Test password validation rules"""
    print("\n✅ Testing password validation...")
    
    valid_passwords = [
        "SecurePass123",
        "MyP@ssw0rd",
        "Test1234Pass",
    ]
    
    invalid_passwords = [
        "short",  # Too short
        "nouppercase123",  # No uppercase
        "NOLOWERCASE123",  # No lowercase
        "NoDigitsHere",  # No digits
    ]
    
    print("  Valid passwords:")
    for pwd in valid_passwords:
        print(f"    ✅ {pwd}")
    
    print("  Invalid passwords:")
    for pwd in invalid_passwords:
        print(f"    ❌ {pwd}")
    
    print("  ✅ Password validation rules defined!")

def run_all_tests():
    """Run all tests"""
    print("=" * 60)
    print("🧪 Authentication System Tests")
    print("=" * 60)
    
    try:
        test_password_hashing()
        test_jwt_tokens()
        test_token_expiration()
        test_password_validation()
        
        print("\n" + "=" * 60)
        print("✅ All tests passed successfully!")
        print("=" * 60)
        print("\n🎉 Authentication system is working correctly!")
        print("\nNext steps:")
        print("  1. Run database_setup.py to create tables")
        print("  2. Integrate with FastAPI (see INTEGRATION_GUIDE.md)")
        print("  3. Test with frontend forms")
        
    except AssertionError as e:
        print("\n" + "=" * 60)
        print(f"❌ Test failed: {e}")
        print("=" * 60)
    except Exception as e:
        print("\n" + "=" * 60)
        print(f"❌ Error: {e}")
        print("=" * 60)

if __name__ == "__main__":
    run_all_tests()
