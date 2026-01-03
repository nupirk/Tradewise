from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse
import time
import os
import psutil
from datetime import datetime

def create_health_routes(app: FastAPI):
    """Add health check endpoints to FastAPI app."""
    
    @app.get("/health")
    async def health_check():
        """Basic health check endpoint."""
        return {
            "status": "ok",
            "timestamp": datetime.utcnow().isoformat(),
            "service": "tradewise-fastapi"
        }
    
    @app.get("/health/detailed")
    async def detailed_health():
        """Detailed health check with system metrics."""
        start_time = time.time()
        checks = {}
        
        # Process metrics
        try:
            process = psutil.Process()
            checks['process'] = {
                'status': 'healthy',
                'cpu_percent': process.cpu_percent(interval=0.1),
                'memory_mb': round(process.memory_info().rss / 1024 / 1024, 2),
                'threads': process.num_threads(),
            }
        except Exception as e:
            checks['process'] = {
                'status': 'unhealthy',
                'error': str(e)
            }
        
        # Price cache file check
        try:
            cache_file = 'price_cache.json'
            exists = os.path.exists(cache_file)
            age = time.time() - os.path.getmtime(cache_file) if exists else None
            
            checks['price_cache'] = {
                'status': 'healthy' if exists and age < 600 else 'degraded',
                'exists': exists,
                'age_seconds': round(age, 2) if age else None,
                'size_kb': round(os.path.getsize(cache_file) / 1024, 2) if exists else 0
            }
        except Exception as e:
            checks['price_cache'] = {
                'status': 'unhealthy',
                'error': str(e)
            }
        
        # System resources
        try:
            checks['system'] = {
                'status': 'healthy',
                'cpu_percent': psutil.cpu_percent(interval=0.1),
                'memory_percent': psutil.virtual_memory().percent,
                'disk_percent': psutil.disk_usage('/').percent,
            }
        except Exception as e:
            checks['system'] = {
                'status': 'degraded',
                'error': str(e)
            }
        
        # Overall status
        all_healthy = all(check.get('status') == 'healthy' for check in checks.values())
        any_unhealthy = any(check.get('status') == 'unhealthy' for check in checks.values())
        
        overall_status = 'unhealthy' if any_unhealthy else ('healthy' if all_healthy else 'degraded')
        
        return {
            'status': overall_status,
            'timestamp': datetime.utcnow().isoformat(),
            'service': 'tradewise-fastapi',
            'checks': checks,
            'total_latency_ms': round((time.time() - start_time) * 1000, 2)
        }
    
    @app.get("/health/ready")
    async def readiness_check():
        """Readiness check for load balancers."""
        try:
            # Check if essential files exist
            cache_file = 'price_cache.json'
            if not os.path.exists(cache_file):
                return JSONResponse(
                    status_code=503,
                    content={
                        'status': 'not_ready',
                        'reason': 'price_cache_missing'
                    }
                )
            
            return {
                'status': 'ready',
                'timestamp': datetime.utcnow().isoformat()
            }
        except Exception as e:
            return JSONResponse(
                status_code=503,
                content={
                    'status': 'not_ready',
                    'error': str(e)
                }
            )
    
    @app.get("/health/live")
    async def liveness_check():
        """Liveness check for container orchestration."""
        return {
            'status': 'alive',
            'timestamp': datetime.utcnow().isoformat()
        }
