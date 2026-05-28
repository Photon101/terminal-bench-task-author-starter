FROM python:3.12-slim
WORKDIR /task
COPY . /task
RUN python -m pip install --no-cache-dir pytest
CMD ["bash", "run-tests.sh"]
