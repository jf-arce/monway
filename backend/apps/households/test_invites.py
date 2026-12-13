from datetime import timedelta

import pytest
from django.db import IntegrityError, transaction
from django.utils import timezone

from apps.users.models import User

from .conftest import add_member
from .invites import INVITE_LIFETIME, create_invite, find_invite, hash_token
from .models import Household, HouseholdInvite, HouseholdMember, MemberStatus, Role


@pytest.fixture
def ana() -> User:
    return User.objects.create_user('ana@example.com')


@pytest.mark.django_db
def test_an_invite_stores_only_the_hash(casa: Household, ana: User) -> None:
    invite, token = create_invite(casa, Role.MEMBER, ana)

    assert invite.token_hash == hash_token(token)
    assert len(invite.token_hash) == 64
    assert token not in invite.token_hash
    assert not HouseholdInvite.objects.filter(token_hash=token).exists()


@pytest.mark.django_db
def test_tokens_are_unique_and_long(casa: Household, ana: User) -> None:
    tokens = {create_invite(casa, Role.VIEWER, ana)[1] for _ in range(5)}

    assert len(tokens) == 5
    assert all(len(token) >= 43 for token in tokens)


@pytest.mark.django_db
def test_finds_an_invite_by_its_token(casa: Household, ana: User) -> None:
    invite, token = create_invite(casa, Role.ADMIN, ana)

    assert find_invite(token) == invite
    assert find_invite(token + 'x') is None
    assert find_invite(invite.token_hash) is None


@pytest.mark.django_db
def test_expires_exactly_48_hours_after_creation(casa: Household, ana: User) -> None:
    invite, _ = create_invite(casa, Role.MEMBER, ana)

    assert INVITE_LIFETIME == timedelta(hours=48)
    assert invite.expires_at - invite.created_at == INVITE_LIFETIME
    assert not invite.is_expired(invite.expires_at - timedelta(seconds=1))
    assert invite.is_expired(invite.expires_at)
    assert invite.is_expired(invite.expires_at + timedelta(seconds=1))
    assert not invite.is_expired()


@pytest.mark.django_db
def test_an_invite_cannot_have_the_owner_role(casa: Household, ana: User) -> None:
    with pytest.raises(IntegrityError), transaction.atomic():
        HouseholdInvite.objects.create(
            household=casa, role=Role.OWNER, token_hash='a' * 64, created_by=ana, expires_at=timezone.now()
        )


@pytest.mark.django_db
def test_token_hashes_are_unique(casa: Household, ana: User) -> None:
    kwargs = {'household': casa, 'role': Role.MEMBER, 'created_by': ana, 'expires_at': timezone.now()}
    HouseholdInvite.objects.create(token_hash='b' * 64, **kwargs)

    with pytest.raises(IntegrityError), transaction.atomic():
        HouseholdInvite.objects.create(token_hash='b' * 64, **kwargs)


@pytest.mark.django_db
def test_a_pending_member_cannot_be_owner(casa: Household) -> None:
    with pytest.raises(IntegrityError), transaction.atomic():
        add_member(casa, 'nuevo@example.com', Role.OWNER, MemberStatus.PENDING)

    assert not HouseholdMember.objects.exists()


@pytest.mark.django_db
def test_deleting_the_household_deletes_its_invites(casa: Household, ana: User) -> None:
    create_invite(casa, Role.MEMBER, ana)

    casa.delete()

    assert not HouseholdInvite.objects.exists()


@pytest.mark.django_db
def test_deleting_the_creator_keeps_the_invite(casa: Household, ana: User) -> None:
    invite, _ = create_invite(casa, Role.MEMBER, ana)

    ana.delete()

    invite.refresh_from_db()
    assert invite.created_by is None
