#include "PortSoleilVehicle.h"

#include "Components/BoxComponent.h"
#include "Components/SceneComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "GameFramework/Controller.h"
#include "Kismet/GameplayStatics.h"
#include "UObject/ConstructorHelpers.h"
#include "PortSoleilGameMode.h"

APortSoleilVehicle::APortSoleilVehicle()
{
	PrimaryActorTick.bCanEverTick = true;
	AutoPossessPlayer = EAutoReceiveInput::Disabled;
	VehicleRoot = CreateDefaultSubobject<USceneComponent>(TEXT("VehicleRoot"));
	RootComponent = VehicleRoot;

	BodyMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("BodyMesh"));
	BodyMesh->SetupAttachment(VehicleRoot);
	static ConstructorHelpers::FObjectFinder<UStaticMesh> CubeAsset(TEXT("/Engine/BasicShapes/Cube.Cube"));
	if (CubeAsset.Succeeded())
	{
		BodyMesh->SetStaticMesh(CubeAsset.Object);
	}
	BodyMesh->SetRelativeScale3D(FVector(2.0f, 1.0f, 0.7f));
	BodyMesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);

	VehicleCollision = CreateDefaultSubobject<UBoxComponent>(TEXT("VehicleCollision"));
	VehicleCollision->SetupAttachment(VehicleRoot);
	VehicleCollision->SetBoxExtent(FVector(220.0f, 100.0f, 60.0f));
	VehicleCollision->SetCollisionProfileName(TEXT("BlockAll"));
}

void APortSoleilVehicle::Tick(float DeltaSeconds)
{
	Super::Tick(DeltaSeconds);
	const bool bPlayerDriven = GetController() && GetController()->IsPlayerController();
	if (bPlayerDriven)
	{
		Speed += Throttle * Acceleration * DeltaSeconds;
		if (FMath::IsNearlyZero(Throttle))
		{
			Speed = FMath::MoveToward(Speed, 0.0f, 250.0f * DeltaSeconds);
		}
	}
	else if (AIDriver)
	{
		Speed = FMath::MoveToward(Speed, MaxSpeed * 0.35f, Acceleration * 0.25f * DeltaSeconds);
		if (FMath::RandRange(0, 1000) < 5)
		{
			AddActorWorldRotation(FRotator(0.0f, 15.0f, 0.0f));
		}
	}
	else
	{
		Speed = FMath::MoveToward(Speed, 0.0f, 400.0f * DeltaSeconds);
	}
	Speed = FMath::Clamp(Speed, -700.0f, MaxSpeed);
	const float Direction = Speed < 0.0f ? -1.0f : 1.0f;
	const float Yaw = GetActorRotation().Yaw + Steering * 80.0f * DeltaSeconds * Direction;
	const FVector Forward = FRotator(0.0f, Yaw, 0.0f).Vector();
	SetActorLocation(GetActorLocation() + Forward * Speed * DeltaSeconds, true);
	SetActorRotation(FRotator(0.0f, Yaw, 0.0f));
	Throttle = 0.0f;
}

void APortSoleilVehicle::SetupPlayerInputComponent(UInputComponent* PlayerInputComponent)
{
	Super::SetupPlayerInputComponent(PlayerInputComponent);
	check(PlayerInputComponent);
	PlayerInputComponent->BindAxis("MoveForward", this, &APortSoleilVehicle::DriveForward);
	PlayerInputComponent->BindAxis("MoveRight", this, &APortSoleilVehicle::DriveRight);
	PlayerInputComponent->BindAction("Interact", IE_Pressed, this, &APortSoleilVehicle::ExitVehicle);
}

void APortSoleilVehicle::DriveForward(float Value)
{
	Throttle = Value;
}

void APortSoleilVehicle::DriveRight(float Value)
{
	Steering = Value;
}

void APortSoleilVehicle::ExitVehicle()
{
	if (APortSoleilGameMode* GameMode = Cast<APortSoleilGameMode>(UGameplayStatics::GetGameMode(this)))
	{
		GameMode->ExitVehicle(this);
	}
}
