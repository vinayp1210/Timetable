"""Flask application entry point for TimeTable Genie."""

import os
from backend import create_app

env_name = os.environ.get("FLASK_ENV", "development")
app = create_app(env_name)

if __name__ == "__main__":
    host = os.environ.get("FLASK_HOST", "127.0.0.1")
    port = int(os.environ.get("FLASK_PORT", "5501"))
    app.run(host=host, port=port, debug=app.config.get("DEBUG", True))
