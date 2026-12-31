google.charts.load("current", {packages:["corechart", "bar", "controls", "gauge"]});

var app = angular.module("MogShareApp", ["angularMoment"]);
app.controller("MogShareController", ["$scope", "$http", "$interval", "moment", function( $scope, $http, $interval, moment ) {

function iosYearWeek(timestamp) {
	// ISO 8601 rule that a week belongs to the year containing its Thursday
	const d = new Date(timestamp * 1000);
	const day = d.getUTCDay() || 7;
	d.setUTCDate(d.getUTCDate() + 4 - day);

	const year = d.getUTCFullYear();
	const week = Math.floor((d - Date.UTC(year, 0, 1)) / 604800000) + 1;

	return [year, week];
};
$scope.drawRatingDistribution = function() {
	var dataList = Object.entries($scope.bandCounts)
		.sort(([a], [b]) => a.localeCompare(b));
	dataList.unshift(["Rating", "Count"]);
	var data = google.visualization.arrayToDataTable(dataList);
	var view = new google.visualization.DataView(data);

	const chart_element = document.getElementById("chart_dist");

	var options = {
		width: chart_element.offsetWidth,
		height: chart_element.offsetHeight,
		bar: {groupWidth: "90%"},
		legend: { position: "none" },
		chartArea: { top: 10, bottom: 40, },
	};

	var chart = new google.visualization.ColumnChart(chart_element);
	chart.draw(view, options);
};
$scope.drawWeeklyScans = function() {
	// want ["Week", "2026", "2027",...]
	//      ["W42", 5, 10,...]
	// weeklyScans = ["42"]["2026"]5
	//               ["42"]["2027"]10
	const years = Object.keys($scope.yearlyScans).sort();

	var dataList = Object.keys($scope.weeklyScans)
		.sort((a, b) => a - b)
		.map(week => [
			`W${week}`,
			...years.map(year => $scope.weeklyScans[week][year] ?? 0)
		]);
	dataList.unshift(["Week", ...years]);
	var data = google.visualization.arrayToDataTable(dataList);
	var view = new google.visualization.DataView(data);

	const chart_element = document.getElementById("chart_weekscans");

	var options = {
		width: chart_element.offsetWidth,
		height: chart_element.offsetHeight,
		bar: {groupWidth: "90%"},
		legend: { position: "none" },
		chartArea: { top: 10, bottom: 40,},
	};

	var chart = new google.visualization.ColumnChart(chart_element);
	chart.draw(view, options);
};
////////////////
$scope.drawComparisonDist = function() {
	var dataList = [["Comparisons"],["Comparisons"]];
	Object.entries($scope.comparisonDistData).forEach( function( item ) {
		dataList[0].push(item[0]);
		dataList[1].push(item[1]);
	});

	var data = google.visualization.arrayToDataTable(dataList);
	var view = new google.visualization.DataView(data);

	const chart_element = document.getElementById("chart_comparison_dist");

	var options = {
		isStacked: "percent",
		height: chart_element.offsetHeight,
		chartArea: { left: 10, right: 0, top: 30, bottom: 20 },
		bar: {groupWidth: "90%" },
		legend: {position: 'top', maxLines: 3},
	};

	var chart = new google.visualization.BarChart(chart_element);
	chart.draw(view, options);
};
/////////
function getProvisionalThreshold() { // this is an ELO function
	if ($scope.setCount === 1) { return 1; }

	var threshold = Math.ceil(2 * Math.log($scope.setCount, 2));

	return Math.max(3, Math.min(threshold, 15));  // between 3 and 15
};
$scope.drawVotes = function() {
	// for gauge, need [['Label', 'Value'],['Votes', 5]]
	var dataList = [['Label', 'Value'], ['Votes', $scope.votesCast]];

	var data = google.visualization.arrayToDataTable(dataList);
	var view = new google.visualization.DataView(data);

	const chart_element = document.getElementById("chart_votes");

	var threshold = getProvisionalThreshold();
	var desiredVotes = (threshold * $scope.setCount) / 2;
	var graphMax = Math.max( (Math.floor(desiredVotes / 1000) * 1000) * 1.25, $scope.votesCast );
	var yellowThreshold = desiredVotes - $scope.setCount;

	var options = {
		minorTicks: 5,
		min: 0, max: graphMax,
		redFrom: 0, redTo: yellowThreshold,
		yellowFrom: yellowThreshold, yellowTo: desiredVotes,
		greenFrom: desiredVotes, greenTo: graphMax,
	};

	var chart = new google.visualization.Gauge(chart_element);
	chart.draw(view, options);
};
////////////////
$scope.drawBestThemes = function() {
	var dataList = $scope.bestThemes.map(theme => [`${theme.name} (${theme.n})`, theme.avgRank]);
	dataList.unshift(["Theme", "Average Rank"]);
	var data = google.visualization.arrayToDataTable(dataList);
	var view = new google.visualization.DataView(data);

	const chart_element = document.getElementById("chart_highest_rated_themes");

	var options = {
		width: chart_element.offsetWidth,
		height: chart_element.offsetHeight,
		bar: {groupWidth: "90%"},
		legend: { position: "none" },
		chartArea: { left: 150, top: 10, bottom: 40, },
	};

	var chart = new google.visualization.BarChart(chart_element);
	chart.draw(view, options);
};
$scope.drawWorstThemes = function() {
	var dataList = $scope.worstThemes.map(theme => [`${theme.name} (${theme.n})`, theme.avgRank]);
	dataList.unshift(["Theme", "Average Rank"]);
	var data = google.visualization.arrayToDataTable(dataList);
	var view = new google.visualization.DataView(data);

	const chart_element = document.getElementById("chart_lowest_rated_themes");

	var options = {
		width: chart_element.offsetWidth,
		height: chart_element.offsetHeight,
		bar: {groupWidth: "90%"},
		legend: { position: "none" },
		chartArea: { left: 150, top: 10, bottom: 40, }
	};

	var chart = new google.visualization.BarChart(chart_element);
	chart.draw(view, options);
};
//
$scope.drawSetsByRealm = function() {
	var dataList = $scope.setsByRealm.map(realm => [`${realm.name} (${realm.n})`, realm.avgRank]);
	dataList.unshift(["Realm", "Average Rank"]);
	var data = google.visualization.arrayToDataTable(dataList);
	var view = new google.visualization.DataView(data);

	const chart_element = document.getElementById("chart_highest_by_realm");

	var options = {
		width: chart_element.offsetWidth,
		height: chart_element.offsetHeight,
		bar: {groupWidth: "90%"},
		legend: { position: "none" },
		chartArea: { left: 150, top: 10, bottom: 40, }
	};

	var chart = new google.visualization.BarChart(chart_element);
	chart.draw(view, options);

};
function themeOf(name) {
	var parts = name.split(' ');
	return (parts.length < 2 || parts[0].slice(-2) === "'s") ? parts[0] : parts[0] + ' ' + parts[1];
}
function skip(name) {
	return name.indexOf('Hidden ') === 0 || name.indexOf('Illusion') === 0;
}

$scope.loadData = function() {
	$http.get('MogShare.json?date='+Date.now())
		.then( function( response ) {
			$scope.mogs = response.data.MogShare;
			$scope.dataLoadedAt = new Date();
			$scope.dataLastModified = new Date(response.headers("last-modified"));

			$scope.setsRated = Object.keys($scope.mogs).length;
			$scope.votesCast = 0;
			var ratingSum = 0;
			var BAND = 50;
			$scope.bandCounts = {};
			$scope.weeklyScans = {};
			$scope.yearlyScans = {};

			var setsByTheme = {};
			$scope.comparisonDistData = {};

			$scope.setCount = 0;
			var setsByRealm = {};

			angular.forEach( $scope.mogs, function( item, key ) {
				$scope.setCount += 1;
				$scope.votesCast += item.eloData.comparisons;
				ratingSum += item.eloData.rating;
				var band = Math.floor((item.eloData.rating + (BAND / 2))  / BAND) * BAND;
				$scope.bandCounts[band] = ($scope.bandCounts[band] || 0) + 1;

				var [year, week]= iosYearWeek(item.lastScan);
				$scope.weeklyScans[week] = ($scope.weeklyScans[week] || {});
				$scope.weeklyScans[week][year] = ($scope.weeklyScans[week][year] || 0) + 1;
				$scope.yearlyScans[year] = ($scope.yearlyScans[year] || 0) + 1;

				// set data
				var seen = {};
				item.itemNames.forEach( function( name ) {
					if (!skip(name)) seen[themeOf(name)] = true;
				});
				Object.keys(seen).forEach( function( theme ) {
					(setsByTheme[theme] = setsByTheme[theme] || []).push(item.eloData.rating);
				});

				$scope.comparisonDistData[item.eloData.comparisons] = ($scope.comparisonDistData[item.eloData.comparisons] || 0) + 1;

				item.playerList.forEach( function( name ) {
					var realm = name.split('-')[1].replace(" ", '');
					(setsByRealm[realm] = setsByRealm[realm] || []).push(item.eloData.rating);
				});

			});

			$scope.votesCast /= 2;
			$scope.meanRating = ratingSum / $scope.setsRated;

			$scope.drawComparisonDist();

			$scope.drawRatingDistribution();
			$scope.drawWeeklyScans();

			var MIN_SETS = 12, TOP_N = 8;

			var themeList = Object.keys(setsByTheme)
				.filter(function( theme ) { return setsByTheme[theme].length >= MIN_SETS; })
				.map(function( theme ) {
					var rankList = setsByTheme[theme];
					return {
						name: theme.replace("'s", '\u2019s'),
						n: rankList.length,
						avgRank: rankList.reduce(function( a, b ) { return a + b; }, 0) / rankList.length
					};
				})
				.sort(function( a, b ) { return b.avgRank - a.avgRank; });  // highest first

			$scope.bestThemes  = themeList.slice( 0, TOP_N );
			$scope.worstThemes = themeList.splice(-TOP_N).reverse();
			// console.log($scope.bestThemes, $scope.worstThemes);

			$scope.drawBestThemes();
			$scope.drawWorstThemes();

			$scope.drawVotes();

			var realmList = Object.keys(setsByRealm)
				.filter(function(realm) { return setsByRealm[realm].length >= MIN_SETS; })
				.map(function( realm ) {
					var rankList = setsByRealm[realm];
					return {
						name: realm.replace("'", '\u2019'),
						n: rankList.length,
						avgRank: rankList.reduce(function( a, b ) { return a + b; }, 0) / rankList.length
					};
				})
				.sort(function(a, b) { return b.avgRank - a.avgRank; });

			$scope.setsByRealm = realmList.slice( 0, TOP_N/2 );
			$scope.setsByRealm.push(...realmList.splice(-TOP_N/2));

			$scope.drawSetsByRealm();

		});
};

// initial load
google.charts.setOnLoadCallback($scope.loadData);

var reload = $interval( function() {
	$scope.loadData();
	console.log("Reload here");
	}, 60000);

}]);
