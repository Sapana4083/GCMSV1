// @ts-nocheck
		//-------------------------------------------------------
		// Bootstrap Modal
		//-------------------------------------------------------

		var courtGroupModal = new bootstrap.Modal(
			document.getElementById("courtGroupModal")
		);

		//-------------------------------------------------------
		// DataTable
		//-------------------------------------------------------

		$(document).ready(function() {

			var table = $("#tblCourtGroup").DataTable({

				responsive: true,
				autoWidth: false,
				pageLength: 10,

				lengthMenu: [
					[10, 25, 50, 100, -1],
					[10, 25, 50, 100, "All"]
				],

				dom: 'lBfrtip',

				buttons: [
					{ extend: 'print', className: 'd-none', title: 'Court Group Master' },
					{ extend: 'excelHtml5', className: 'd-none', title: 'Court Group Master' }
				]

			});

			$("#btnPrint").click(function() {
				table.button(0).trigger();
			});

			$("#btnExcel").click(function() {
				table.button(1).trigger();
			});

		});

		//-------------------------------------------------------
		// Add New
		//-------------------------------------------------------

		$("#btnAddCourtGroup").click(function() {

			$("#CourtGroupId").val("");
			$("#CourtGroup").val("");
			$("#CourtGroupCode").val("");
			$("#InActive").prop("checked", false);
			$("#lblStatus").text("Active");
			$("#errCourtGroup").text("");
			$("#errCourtGroupCode").text("");

			courtGroupModal.show();

		});

		//-------------------------------------------------------
		// Toggle Active / InActive
		//-------------------------------------------------------

		$("#InActive").change(function() {

			if ($(this).is(":checked")) {
				$("#lblStatus").text("Inactive");
			} else {
				$("#lblStatus").text("Active");
			}

		});

		//-------------------------------------------------------
		// Validate Form
		//-------------------------------------------------------

		function validateCourtGroup() {

			var isValid = true;

			$("#errCourtGroup").text("");
			$("#errCourtGroupCode").text("");

			if ($("#CourtGroup").val().trim() === "") {
				$("#errCourtGroup").text("Court Group is required.");
				isValid = false;
			}

			if ($("#CourtGroupCode").val().trim() === "") {
				$("#errCourtGroupCode").text("Court Group Code is required.");
				isValid = false;
			}

			return isValid;

		}

		//-------------------------------------------------------
		// Save (Add / Update)  --- THIS WAS MISSING
		//-------------------------------------------------------

		$("#btnSave").click(function() {

			if (!validateCourtGroup()) {
				return;
			}

			var model = {
				CourtGroupId: $("#CourtGroupId").val() || 0,
				CourtGroup: $("#CourtGroup").val().trim(),
				CourtGroupCode: $("#CourtGroupCode").val().trim().toUpperCase(),
				InActive: $("#InActive").is(":checked") ? 1 : 0
			};

			var token = $('input[name="__RequestVerificationToken"]').val();

			$("#btnSave").prop("disabled", true);

			$.ajax({

				url: "/CourtMaster/SaveCourtGroup",
				type: "POST",
				data: model,

				headers: {
					"RequestVerificationToken": token
				},

				success: function(response) {

					if (response.success) {
						courtGroupModal.hide();
						location.reload();
					} else {
						GCMS.alert(response.message);
					}

				},

				error: function() {
					GCMS.alert("Unable to save Court Group.");
				},

				complete: function() {
					$("#btnSave").prop("disabled", false);
				}

			});

		});

		//-------------------------------------------------------
		// Edit Record
		//-------------------------------------------------------

		$(document).on("click", ".edit", function() {

			var id = $(this).data("id");

			$.ajax({

				url: "/CourtMaster/GetCourtGroup",
				type: "GET",
				data: { id: id },

				success: function(response) {

					if (response.success == false) {
						GCMS.alert(response.message);
						return;
					}

					$("#CourtGroupId").val(response.courtGroupId);
					$("#CourtGroup").val(response.courtGroup);
					$("#CourtGroupCode").val(response.courtGroupCode);

					if (response.inActive == 1) {
						$("#InActive").prop("checked", true);
						$("#lblStatus").text("Inactive");
					} else {
						$("#InActive").prop("checked", false);
						$("#lblStatus").text("Active");
					}

					$("#errCourtGroup").text("");
					$("#errCourtGroupCode").text("");

					courtGroupModal.show();

				},

				error: function() {
					GCMS.alert("Unable to load Court Group.");
				}

			});

		});

	