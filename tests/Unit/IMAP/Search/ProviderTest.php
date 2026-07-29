<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 Nextcloud GmbH and Nextcloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Mail\Tests\Unit\IMAP\Search;

use ChristophWurst\Nextcloud\Testing\TestCase;
use Horde_Imap_Client_Ids;
use Horde_Imap_Client_Search_Query;
use Horde_Imap_Client_Socket;
use OCA\Mail\Account;
use OCA\Mail\Db\Mailbox;
use OCA\Mail\IMAP\IMAPClientFactory;
use OCA\Mail\IMAP\Search\Provider;
use OCA\Mail\Service\Search\SearchQuery;
use PHPUnit\Framework\MockObject\MockObject;

class ProviderTest extends TestCase {
	/** @var IMAPClientFactory|MockObject */
	private $clientFactory;

	/** @var Provider */
	private $provider;

	protected function setUp(): void {
		parent::setUp();

		$this->clientFactory = $this->createMock(IMAPClientFactory::class);
		$this->provider = new Provider($this->clientFactory);
	}

	private function mockClientCapturingQuery(): Horde_Imap_Client_Search_Query {
		$client = $this->createMock(Horde_Imap_Client_Socket::class);
		$this->clientFactory->method('getClient')->willReturn($client);

		$capturedQuery = null;
		$client->expects($this->once())
			->method('search')
			->willReturnCallback(function ($mailbox, $query) use (&$capturedQuery) {
				$capturedQuery = $query;
				return ['match' => new Horde_Imap_Client_Ids([1, 2, 3])];
			});
		$client->expects($this->once())->method('logout');

		$account = $this->createMock(Account::class);
		$mailbox = $this->createMock(Mailbox::class);
		$mailbox->method('getName')->willReturn('INBOX');

		$searchQuery = new SearchQuery();
		$searchQuery->addBody('foo');
		$searchQuery->addBody('bar');
		$searchQuery->setMatch($this->matchMode);

		$this->provider->findMatches($account, $mailbox, $searchQuery);

		return $capturedQuery;
	}

	private string $matchMode = 'allof';

	public function testAllOfMatchAndsBodyTokens(): void {
		$this->matchMode = 'allof';

		$query = $this->mockClientCapturingQuery();

		$imapSearchString = (string)$query;
		$this->assertStringNotContainsString('OR', $imapSearchString);
		$this->assertStringContainsString('foo', $imapSearchString);
		$this->assertStringContainsString('bar', $imapSearchString);
	}

	public function testAnyOfMatchOrsBodyTokens(): void {
		$this->matchMode = 'anyof';

		$query = $this->mockClientCapturingQuery();

		$imapSearchString = (string)$query;
		$this->assertStringContainsString('OR', $imapSearchString);
		$this->assertStringContainsString('foo', $imapSearchString);
		$this->assertStringContainsString('bar', $imapSearchString);
	}

	public function testSingleBodyTokenIsNotWrappedInOr(): void {
		$client = $this->createMock(Horde_Imap_Client_Socket::class);
		$this->clientFactory->method('getClient')->willReturn($client);

		$capturedQuery = null;
		$client->expects($this->once())
			->method('search')
			->willReturnCallback(function ($mailbox, $query) use (&$capturedQuery) {
				$capturedQuery = $query;
				return ['match' => new Horde_Imap_Client_Ids([1])];
			});

		$account = $this->createMock(Account::class);
		$mailbox = $this->createMock(Mailbox::class);
		$mailbox->method('getName')->willReturn('INBOX');

		$searchQuery = new SearchQuery();
		$searchQuery->addBody('foo');
		$searchQuery->setMatch('anyof');

		$this->provider->findMatches($account, $mailbox, $searchQuery);

		$imapSearchString = (string)$capturedQuery;
		$this->assertStringNotContainsString('OR', $imapSearchString);
		$this->assertStringContainsString('foo', $imapSearchString);
	}
}
