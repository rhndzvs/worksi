from enum import StrEnum


class InterviewType(StrEnum):
    INITIAL_SCREENING = "initial_screening"
    PHONE = "phone"
    TECHNICAL = "technical"
    BEHAVIORAL = "behavioral"
    PANEL = "panel"
    FINAL = "final"
    OTHER = "other"


class InterviewFormat(StrEnum):
    ONLINE = "online"
    PHONE = "phone"
    IN_PERSON = "in_person"
    NOT_SPECIFIED = "not_specified"


class InterviewStatus(StrEnum):
    SCHEDULED = "scheduled"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    RESCHEDULED = "rescheduled"


class AssessmentType(StrEnum):
    TECHNICAL_TEST = "technical_test"
    CODING_CHALLENGE = "coding_challenge"
    TAKE_HOME = "take_home"
    PERSONALITY = "personality"
    APTITUDE = "aptitude"
    CASE_STUDY = "case_study"
    OTHER = "other"


class AssessmentStatus(StrEnum):
    NOT_STARTED = "not_started"
    IN_PROGRESS = "in_progress"
    SUBMITTED = "submitted"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class TaskType(StrEnum):
    FOLLOW_UP_EMAIL = "follow_up_email"
    FOLLOW_UP_CALL = "follow_up_call"
    RESEARCH_COMPANY = "research_company"
    PREPARE_INTERVIEW = "prepare_interview"
    PREPARE_ASSESSMENT = "prepare_assessment"
    SUBMIT_APPLICATION = "submit_application"
    OTHER = "other"


class TaskPriority(StrEnum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


class TaskStatus(StrEnum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class ActivityType(StrEnum):
    INTERVIEW = "interview"
    ASSESSMENT = "assessment"
    TASK = "task"
    CONTACT = "contact"
    NOTE = "note"
