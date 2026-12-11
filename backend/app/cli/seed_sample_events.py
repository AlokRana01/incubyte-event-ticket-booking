from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime, time, timedelta
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.event import Event


@dataclass(frozen=True)
class SampleEventSpec:
    """Blueprint for an idempotent demo/sample event record."""

    event_code: str
    name: str
    category: str
    description: str
    days_ahead: int
    start_time: time
    end_time: time
    venue: str
    venue_address: str
    city: str
    ticket_price: Decimal
    total_seats: int
    available_seats: int
    image_url: str


# Clearly marked demo/sample event records across all 12 requested categories.
SAMPLE_EVENTS: tuple[SampleEventSpec, ...] = (
    SampleEventSpec(
        event_code="SAMPLE-TECH-01",
        name="Gujarat Cloud & Systems Summit",
        category="Technology Conference",
        description=(
            "An industry conference exploring resilient distributed systems, Kubernetes "
            "platform engineering, and production observability with architecture talks "
            "from engineering leaders across western India."
        ),
        days_ahead=14,
        start_time=time(9, 30),
        end_time=time(17, 30),
        venue="Gujarat University Convention & Exhibition Centre",
        venue_address="132 Feet Ring Road, Navrangpura, Ahmedabad 380009",
        city="Ahmedabad",
        ticket_price=Decimal("1499.00"),
        total_seats=300,
        available_seats=185,
        image_url="/uploads/samples/technology-conference.png",
    ),
    SampleEventSpec(
        event_code="SAMPLE-AIML-02",
        name="Applied Generative AI & LLM Engineering Lab",
        category="AI & Machine Learning Workshop",
        description=(
            "Full-day hands-on workshop covering retrieval-augmented generation, fine-tuning "
            "open-weight models, and evaluation pipelines. Bring your laptop for guided "
            "coding exercises with production benchmarks."
        ),
        days_ahead=18,
        start_time=time(10, 0),
        end_time=time(16, 30),
        venue="IIT Gandhinagar Research Park Auditorium",
        venue_address="Palaj Campus, Gandhinagar 382355",
        city="Gandhinagar",
        ticket_price=Decimal("999.00"),
        total_seats=80,
        available_seats=34,
        image_url="/uploads/samples/ai-ml-workshop.png",
    ),
    SampleEventSpec(
        event_code="SAMPLE-STRT-03",
        name="Sabarmati Founders & Seed Investors Mixer",
        category="Startup Networking Event",
        description=(
            "Curated evening meetup connecting early-stage founders, angel syndicates, "
            "and product builders over lightning product demos and structured peer "
            "roundtables along the Sabarmati Riverfront."
        ),
        days_ahead=21,
        start_time=time(18, 0),
        end_time=time(21, 0),
        venue="Riverfront Event Centre West",
        venue_address="Sabarmati Riverfront Road, Ashram Road, Ahmedabad 380009",
        city="Ahmedabad",
        ticket_price=Decimal("0.00"),
        total_seats=120,
        available_seats=48,
        image_url="/uploads/samples/startup-networking.png",
    ),
    SampleEventSpec(
        event_code="SAMPLE-BIZ-04",
        name="Western India Enterprise & Growth Forum",
        category="Business Summit",
        description=(
            "Executive summit focused on sustainable B2B expansion, export supply chains, "
            "and digital transformation strategy featuring CFO panels and real-world case "
            "studies from high-growth enterprises."
        ),
        days_ahead=25,
        start_time=time(9, 0),
        end_time=time(17, 0),
        venue="Mahatma Mandir Convention Centre",
        venue_address="Sector 13C, Near Kh-Road Circle, Gandhinagar 382016",
        city="Gandhinagar",
        ticket_price=Decimal("2499.00"),
        total_seats=400,
        available_seats=220,
        image_url="/uploads/samples/business-summit.png",
    ),
    SampleEventSpec(
        event_code="SAMPLE-MUSC-05",
        name="Indie Acoustic & Fusion Night Under the Stars",
        category="Live Music Concert",
        description=(
            "Open-air evening concert bringing together indie acoustic bands, classical "
            "fusion percussionists, and a multi-stage light show at Ahmedabad's premier "
            "amphitheatre lawn."
        ),
        days_ahead=28,
        start_time=time(19, 0),
        end_time=time(22, 30),
        venue="GMDC Ground Open Amphitheatre",
        venue_address="University Area, Memnagar, Ahmedabad 380052",
        city="Ahmedabad",
        ticket_price=Decimal("799.00"),
        total_seats=500,
        available_seats=140,
        image_url="/uploads/samples/live-music-concert.png",
    ),
    SampleEventSpec(
        event_code="SAMPLE-CMDY-06",
        name="Late Evening Comedy Showcase: Gujarati & Hindi",
        category="Stand-up Comedy Show",
        description=(
            "Ninety minutes of sharp observational comedy and clean crowd work featuring "
            "three touring headliners from Ahmedabad and Mumbai in an intimate theatre "
            "seating layout."
        ),
        days_ahead=31,
        start_time=time(20, 0),
        end_time=time(21, 45),
        venue="Natrani Amphitheatre",
        venue_address="Usmanpura Riverfront Promenade, Ahmedabad 380013",
        city="Ahmedabad",
        ticket_price=Decimal("499.00"),
        total_seats=120,
        available_seats=0,
        image_url="/uploads/samples/standup-comedy-show.png",
    ),
    SampleEventSpec(
        event_code="SAMPLE-SPRT-07",
        name="Ahmedabad Premier T20 Night Knockout",
        category="Sports Tournament",
        description=(
            "Floodlit quarter-final cricket tournament clash featuring regional club "
            "champions, fan zones, and live stadium commentary. Gates open 90 minutes "
            "prior to the first delivery."
        ),
        days_ahead=35,
        start_time=time(18, 30),
        end_time=time(22, 30),
        venue="EKA Arena by TransStadia",
        venue_address="Kankaria Lake Road, Maninagar, Ahmedabad 380022",
        city="Ahmedabad",
        ticket_price=Decimal("899.00"),
        total_seats=600,
        available_seats=275,
        image_url="/uploads/samples/sports-tournament.png",
    ),
    SampleEventSpec(
        event_code="SAMPLE-DATA-08",
        name="Production Data Science & Time-Series Intensive",
        category="Data Science Workshop",
        description=(
            "Practical workshop demonstrating feature engineering, demand forecasting, "
            "and statistical A/B experimentation using Python, pandas, and PostgreSQL "
            "analytics workflows."
        ),
        days_ahead=39,
        start_time=time(10, 0),
        end_time=time(16, 0),
        venue="IIM Ahmedabad New Campus Seminar Block",
        venue_address="Vastrapur, Ahmedabad 380015",
        city="Ahmedabad",
        ticket_price=Decimal("1199.00"),
        total_seats=90,
        available_seats=52,
        image_url="/uploads/samples/data-science-workshop.png",
    ),
    SampleEventSpec(
        event_code="SAMPLE-PHOT-09",
        name="Monochrome Streets of Old Ahmedabad Exhibition",
        category="Photography Exhibition",
        description=(
            "Curated gallery showcase of 80 silver-gelatin and digital documentary prints "
            "capturing pol architecture, textile artisans, and dawn markets, accompanied "
            "by a guided curator walk."
        ),
        days_ahead=42,
        start_time=time(11, 0),
        end_time=time(19, 0),
        venue="Amdavad ni Gufa Art Gallery",
        venue_address="Kasturbhai Lalbhai Campus, University Road, Ahmedabad 380009",
        city="Ahmedabad",
        ticket_price=Decimal("0.00"),
        total_seats=150,
        available_seats=96,
        image_url="/uploads/samples/photography-exhibition.png",
    ),
    SampleEventSpec(
        event_code="SAMPLE-ENTR-10",
        name="Bootstrapped to Scale: Product Entrepreneurship Seminar",
        category="Entrepreneurship Seminar",
        description=(
            "Candid seminar examining customer discovery, pricing discipline, and "
            "sustainable unit economics for first-time technical and non-technical "
            "founders building profitable software products."
        ),
        days_ahead=46,
        start_time=time(14, 0),
        end_time=time(18, 0),
        venue="CIIE.CO Innovation Hall",
        venue_address="Sargam Marg, Vastrapur, Ahmedabad 380015",
        city="Ahmedabad",
        ticket_price=Decimal("499.00"),
        total_seats=140,
        available_seats=78,
        image_url="/uploads/samples/entrepreneurship-seminar.png",
    ),
    SampleEventSpec(
        event_code="SAMPLE-CULT-11",
        name="Vadodara Folk Heritage & Craft Mela",
        category="Cultural Festival",
        description=(
            "Weekend celebration of traditional Gujarati folk music, handloom weaving "
            "demonstrations, terracotta craft pavilions, and regional culinary stalls "
            "under festive courtyard lighting."
        ),
        days_ahead=50,
        start_time=time(16, 0),
        end_time=time(22, 0),
        venue="Sayaji Baug Heritage Lawn",
        venue_address="Vinoba Bhave Road, Sayajiganj, Vadodara 390005",
        city="Vadodara",
        ticket_price=Decimal("0.00"),
        total_seats=450,
        available_seats=310,
        image_url="/uploads/samples/cultural-festival.png",
    ),
    SampleEventSpec(
        event_code="SAMPLE-WEB-12",
        name="Modern Full-Stack Web Development Bootcamp",
        category="Web Development Bootcamp",
        description=(
            "Project-driven weekend bootcamp covering React 19, TypeScript, Tailwind CSS, "
            "REST API integration, and automated frontend testing through real-world "
            "pair-programming exercises."
        ),
        days_ahead=54,
        start_time=time(9, 30),
        end_time=time(17, 0),
        venue="91springboard Koramangala Hub",
        venue_address="80 Feet Road, 4th Block, Koramangala, Bengaluru 560034",
        city="Bengaluru",
        ticket_price=Decimal("1299.00"),
        total_seats=75,
        available_seats=29,
        image_url="/uploads/samples/web-dev-bootcamp.png",
    ),
)


def seed_sample_events(db: Session) -> int:
    """Insert missing demo/sample events idempotently without modifying existing records."""
    base_date = datetime.now(UTC).date()
    existing_codes = set(db.scalars(select(Event.event_code)).all())

    created_count = 0
    for spec in SAMPLE_EVENTS:
        if spec.event_code in existing_codes:
            continue

        event_date_only = base_date + timedelta(days=spec.days_ahead)
        event_dt = datetime.combine(event_date_only, spec.start_time, tzinfo=UTC)

        event = Event(
            event_code=spec.event_code,
            name=spec.name,
            description=spec.description,
            category=spec.category,
            event_date=event_dt,
            start_time=spec.start_time,
            end_time=spec.end_time,
            venue=spec.venue,
            venue_address=spec.venue_address,
            city=spec.city,
            ticket_price=spec.ticket_price,
            total_seats=spec.total_seats,
            available_seats=spec.available_seats,
            image_url=spec.image_url,
            is_active=True,
        )
        db.add(event)
        created_count += 1

    if created_count > 0:
        db.commit()

    return created_count


def main() -> int:
    """CLI entry point for populating sample development events."""
    with SessionLocal() as db:
        inserted = seed_sample_events(db)
    print(f"Sample event seed complete: inserted {inserted} new event(s).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
