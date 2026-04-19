class DomainError(ValueError):
    """Base error for invalid domain state or unsupported business operation."""


class ValidationError(DomainError):
    """Raised when input violates fail-fast domain validation."""
