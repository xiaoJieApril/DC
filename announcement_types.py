"""Registry of announcement kinds and their supported draft fields."""

ANNOUNCEMENT_TYPES = {
    "crowdfunding": {
        "label": "Crowdfunding / Flower Stand / Ad Board",
        "fields": ("draft_illustrator", "draft_funding_goal", "draft_minimum_donation", "draft_donation_url"),
        "template": {
            "title": "[Grá-VT Project] {Talent / Group Name} — {Project Type, e.g., Flower Stand / Birthday Billboard} Project!",
            "body": "Hey everyone! ✨\n\nWith {Talent / Group Name}’s {Event / Milestone, e.g., 1st Solo Live / Birthday / hololive Meet at Comic Fiesta 2026} coming up, we’re super excited to announce a dedicated {flower stand / birthday billboard} project to show our love and support from Malaysia!\n\nWhether you're a longtime fan or simply excited for the occasion, we’re pooling our love together to create a warm Malaysian surprise for {Talent / Group Name}. Let's make this an unforgettable milestone together!\n\nWhat's this project about?\n\nInitiated by {Organizer / Lead Name} and organized by Grá-VT, this crowdfunding project will fund a custom {flower stand / billboard} displayed at {Venue Name} during {Event Name}. The artwork is illustrated by {Artist Name} ({@handle}), and as a thank-you for your support, {mention perks briefly, e.g., every donor will receive a special commemorative postcard / your nickname will appear on the donor board}!\n\nEvery bit of support means a lot — thank you for helping us make this special for {Talent / Group Name}! 💛✨",
        },
    },
    "offkai": {
        "label": "Offkai / Watchalong / Convention Booth",
        "fields": (),
        "template": {
            "title": "[Grá-VT Event] Join us for {Event Name / Offkai / Booth Title}! 🎉",
            "body": "Hey everyone! 👋✨\n\nMark your calendars because Grá-VT is hosting an official offline gathering! We’re coming together for {Event Name} at {Venue / Booth Location} to hang out, celebrate, and share our love for VTubers with fellow fans.\n\nWhat can you expect?\n\n{2–3 natural sentences describing the vibe and highlights. E.g.: Join us for a fun-filled evening with a full buffet dinner, exclusive door gifts, and a chance to hang out with fellow fans! / Drop by our booth to check out our members' itabag and mochidoru displays, take photos, and bring your own oshi along!}\n\nWe can't wait to see you there and spend an awesome time together! See you soon! ✨",
        },
    },
}

DEFAULT_ANNOUNCEMENT_TYPE = "crowdfunding"


def normalize_announcement_type(value):
    value = str(value or DEFAULT_ANNOUNCEMENT_TYPE).strip().lower()
    if value not in ANNOUNCEMENT_TYPES:
        raise ValueError("Unsupported announcement type.")
    return value
