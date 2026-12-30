FROM python:3.12-slim
WORKDIR /srv
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY requirements.txt ./
RUN python -m pip install --no-cache-dir -r requirements.txt
COPY app/ app/
COPY migrations/ migrations/
USER 10001
CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0"]
