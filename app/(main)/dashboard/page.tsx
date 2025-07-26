const DashboardPage = () => {
  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Investment Portfolio Card */}
        <div className="bg-white shadow-md rounded-lg p-4">
          <h2 className="text-lg font-semibold mb-2">Investment Portfolio</h2>
          <p className="text-gray-600">Total Value:</p>
          <p className="text-2xl font-bold">Coming Soon!</p>
        </div>

        {/* Another Card Example */}
        <div className="bg-white shadow-md rounded-lg p-4">
          <h2 className="text-lg font-semibold mb-2">Account Balance</h2>
          <p className="text-gray-600">Current Balance:</p>
          <p className="text-2xl font-bold">₹1,00,000</p>
        </div>

        {/* Another Card Example */}
        <div className="bg-white shadow-md rounded-lg p-4">
          <h2 className="text-lg font-semibold mb-2">Recent Transactions</h2>
          <p className="text-gray-600">Last Transaction:</p>
          <p className="text-xl">₹5,000</p>
        </div>
      </div>
    </div>
  )
}

export default DashboardPage
