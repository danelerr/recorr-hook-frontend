import { Button, Card, Chip, Avatar, Tabs, Alert } from "@heroui/react";

function App() {


  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold text-foreground">Deep DeFi Dashboard</h1>
            <p className="text-muted">Async • Batched • CoW • Dynamic Fee</p>
          </div>
          
          <div className="flex items-center gap-4">
            <Avatar size="md" className="border-2 border-border">
              <Avatar.Image src="https://i.pravatar.cc/150" alt="User" />
              <Avatar.Fallback>JD</Avatar.Fallback>
            </Avatar>
          </div>
        </div>

        {/* Alert */}
        <Alert className="border border-border bg-accent/10">
          <Alert.Title className="text-accent">CoW Protocol Active</Alert.Title>
          <Alert.Description className="text-muted">Gas savings: 24.5%</Alert.Description>
        </Alert>

        {/* Tabs */}
        <Tabs defaultSelectedKey="orders">
          <Tabs.ListContainer>
            <Tabs.List aria-label="Sections">
              <Tabs.Tab id="orders">Orders<Tabs.Indicator /></Tabs.Tab>
              <Tabs.Tab id="history">History<Tabs.Indicator /></Tabs.Tab>
            </Tabs.List>
          </Tabs.ListContainer>
          <Tabs.Panel id="orders" className="pt-4"><p className="text-muted">Active orders</p></Tabs.Panel>
          <Tabs.Panel id="history" className="pt-4"><p className="text-muted">Transaction history</p></Tabs.Panel>
        </Tabs>

        {/* Cards con estados */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card variant="default" className="border border-border">
            <Card.Header>
              <div className="flex flex-col gap-2">
                <Card.Title>Transaction #1</Card.Title>
                <Chip color="warning" variant="soft" size="sm">Pending</Chip>
              </div>
            </Card.Header>
            <Card.Content>
              <p className="text-muted text-sm">Batched transaction awaiting execution</p>
            </Card.Content>
          </Card>

          <Card variant="default" className="border border-border">
            <Card.Header>
              <div className="flex flex-col gap-2">
                <Card.Title>Transaction #2</Card.Title>
                <Chip color="success" variant="soft" size="sm">Settled</Chip>
              </div>
            </Card.Header>
            <Card.Content>
              <p className="text-muted text-sm">CoW protocol execution completed</p>
            </Card.Content>
          </Card>

          <Card variant="default" className="border border-border">
            <Card.Header>
              <div className="flex flex-col gap-2">
                <Card.Title>Transaction #3</Card.Title>
                <Chip color="danger" variant="soft" size="sm">Expired</Chip>
              </div>
            </Card.Header>
            <Card.Content>
              <p className="text-muted text-sm">Transaction expired without execution</p>
            </Card.Content>
          </Card>
        </div>

        {/* Botones */}
        <div className="flex flex-wrap gap-4 justify-center">
          <Button variant="primary" size="lg" className="font-semibold bg-accent">Create Order</Button>
          <Button variant="secondary" size="lg" className="font-semibold">View Analytics</Button>
          <Button variant="tertiary" size="lg" className="font-semibold">Connect Wallet</Button>
        </div>

        {/* Features */}
        <Card variant="default" className="border border-border">
          <Card.Header><Card.Title className="text-2xl">DeFi Features</Card.Title></Card.Header>
          <Card.Content className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-cyan-400 font-semibold">✓</span>
              <span className="text-foreground">Async execution engine</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-cyan-400 font-semibold">✓</span>
              <span className="text-foreground">Batched transactions</span>
            </div>
          </Card.Content>
        </Card>
      </div>
    </div>
  );
}

export default App;
