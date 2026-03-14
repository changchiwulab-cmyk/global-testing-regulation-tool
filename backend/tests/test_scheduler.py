import pytest


class TestSchedulerSetup:
    def test_setup_scheduler_returns_scheduler(self):
        from app.scheduler import setup_scheduler
        sched = setup_scheduler()
        assert sched is not None

    def test_bsmi_job_registered(self):
        from app.scheduler import setup_scheduler
        sched = setup_scheduler()
        job_ids = [job.id for job in sched.get_jobs()]
        assert "bsmi_weekly" in job_ids

    def test_bsmi_job_max_instances(self):
        from app.scheduler import setup_scheduler
        sched = setup_scheduler()
        job = sched.get_job("bsmi_weekly")
        assert job.max_instances == 1

    def test_bsmi_job_is_cron(self):
        from app.scheduler import setup_scheduler
        from apscheduler.triggers.cron import CronTrigger
        sched = setup_scheduler()
        job = sched.get_job("bsmi_weekly")
        assert isinstance(job.trigger, CronTrigger)
