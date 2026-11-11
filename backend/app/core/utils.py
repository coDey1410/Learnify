import re
import unicodedata

try:
    from slugify import slugify as _slugify

    def slugify(value: str) -> str:
        """Generates URL-friendly slug using python-slugify library."""
        return _slugify(str(value))

except ImportError:

    def slugify(value: str) -> str:
        """Fallback slugify using Python standard library (unicodedata + regex)."""
        value = (
            unicodedata.normalize("NFKD", str(value))
            .encode("ascii", "ignore")
            .decode("ascii")
        )
        value = re.sub(r"[^\w\s-]", "", value.lower())
        return re.sub(r"[-\s]+", "-", value).strip("-_")

